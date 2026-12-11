# Requirements Document

## Introduction

The repository is a README-only starter. This feature turns it into one TypeScript React application that builds a Samsung Tizen `.wgt` and an LG webOS `.ipk` from a shared shell. Each platform has three device builds: development (`dev`), staging (`stg`), and production (`prod`). The shell is a 1920×1080 stage with D-pad focus, Back, and an exit confirmation. It is not a home screen or a video player.

The engine floor is 2020: webOS TV 5 (Chromium 68) is the stricter engine, and Tizen 5.5 is Chromium 69. Playwright on current Chromium is not evidence that the bundle runs on Chromium 68. A static engine scan and a production render are that evidence.

Packaging and install invoke the `tizen` and `ares-*` CLIs against an already-running emulator or developer-mode TV. The starter does not install SDKs, start virtual machines, or produce store-submission assets. Home rail, video playback, Luna services, `webapis` beyond key registration and application exit, Enact, CAPH, npm workspaces, Turborepo, `@vitejs/plugin-legacy`, and screenshot baselines are out of scope.

These requirements restate the behavior in `PLAN.md`. The Node engine range matches Vite 8.4.2, the current Vite release, whose `engines.node` is `^20.19.0 || >=22.12.0`.

## Glossary

- **Starter**: The single npm package that contains the shared UI, both platform entries, the manifests, and the build, test, package, and install scripts.
- **Tizen App**: The Samsung Tizen entry point under `src/apps/tizen`, including its `index.html` and the adapter it passes into the shared UI.
- **WebOS App**: The LG webOS entry point under `src/apps/webos`, including its `index.html` and the adapter it passes into the shared UI.
- **Shared UI**: The React shell under `src/shared/ui` that renders the stage, focus, and exit confirmation without importing either platform adapter.
- **Platform Interface**: The platform contract under `src/shared/platform` that exposes the platform name, key registration, and exit.
- **Tizen Adapter**: The Platform Interface implementation that calls the Tizen `tizen` global and types that global only inside its own module.
- **WebOS Adapter**: The Platform Interface implementation that calls the webOS `webOS` global and types that global only inside its own module.
- **Shell**: The fixed 1920×1080 stage rendered by the Shared UI, scaled to the viewport, showing the platform name, the Build Env, and two focusable controls.
- **Build Env**: One of `dev` (development), `stg` (staging), or `prod` (production). It selects the Vite mode and the output directory. It does not select the platform.
- **Stage Control**: One of the two focusable controls shown on the Shell outside the exit confirmation.
- **Focus Controller**: The logic that moves a single `data-focused` marker with the direction keys and, on webOS, with pointer hover.
- **Back Controller**: The state machine that opens and dismisses the exit confirmation in response to Back and Enter.
- **Exit Confirmation**: The dialog opened by Back, with Stay and Exit actions.
- **Visual System**: The custom CSS token set in `src/shared/ui/tokens.css`. No Tailwind and no UI kit.
- **Polyfill Script**: The classic script `src/polyfills.js` that supplies JavaScript APIs missing from Chrome 68 before React loads.
- **Engine Scan**: The production check that rejects emitted JavaScript syntax and CSS features Chrome 68 cannot parse.
- **Manifest Check**: The production check that reads the copied manifests, icon dimensions, asset URLs, and the vendored `webOSTV.js` hash.
- **Package Script**: The opt-in script that calls `tizen package` or `ares-package` on `dist/<platform>/<build-env>`.
- **Install Script**: The opt-in script that installs the built package onto the device named by the environment.
- **Unit Suite**: The Vitest tests for focus, Back, key codes, and manifest identity rules.
- **End-to-End Suite**: The Playwright spec that drives both dev servers in current Chromium at 1920×1080 with simulated remote keys.

## Requirements

### Requirement 1: Single npm package

**User Story:** As a developer, I want one npm package for both TV platforms, so that I do not maintain two toolchains.

#### Acceptance Criteria

1. THE Starter SHALL use npm with exactly one `package.json`.
2. THE Starter SHALL commit `package-lock.json`.
3. THE Starter SHALL NOT use npm workspaces.
4. THE Starter SHALL NOT use Turborepo.
5. THE Starter SHALL set `engines.node` to `^20.19.0 || >=22.12.0`.
6. THE Starter SHALL set `package.json` `version` to a `major.minor.patch` value of the form `x.y.z`.
7. THE Starter SHALL implement build, package, install, engine-scan, and manifest-check behavior in `scripts/*.mjs`.
8. WHEN an npm script needs that behavior, THE Starter SHALL forward arguments to the matching file under `scripts/` and SHALL NOT implement that behavior inline in `package.json`.

### Requirement 2: Source boundaries

**User Story:** As a developer, I want shared UI and two app entries, so that the shells can diverge later without either platform calling the other.

#### Acceptance Criteria

1. THE Starter SHALL keep shared UI source in `src/shared/ui` and the Platform Interface source in `src/shared/platform`.
2. THE Starter SHALL keep the Tizen App in `src/apps/tizen` and the WebOS App in `src/apps/webos`.
3. WHEN the Tizen App starts, THE Tizen App SHALL pass the Tizen Adapter into the Shared UI.
4. WHEN the WebOS App starts, THE WebOS App SHALL pass the WebOS Adapter into the Shared UI.
5. THE Shared UI SHALL NOT import the Tizen Adapter.
6. THE Shared UI SHALL NOT import the WebOS Adapter.
7. THE Tizen App SHALL NOT import the WebOS Adapter.
8. THE WebOS App SHALL NOT import the Tizen Adapter.
9. IF `src/shared` imports from `src/apps`, THEN THE Starter SHALL fail lint.
10. IF the Tizen App imports the WebOS Adapter, THEN THE Starter SHALL fail lint.
11. IF the WebOS App imports the Tizen Adapter, THEN THE Starter SHALL fail lint.

### Requirement 3: TypeScript, React, and Vite

**User Story:** As a developer, I want a strict TypeScript React build on current Vite, so that the bundle target is explicit and is not inherited from the TypeScript target.

#### Acceptance Criteria

1. THE Starter SHALL compile application source with TypeScript `strict` enabled.
2. THE Starter SHALL set TypeScript `noEmit` so `tsc` does not emit the bundle.
3. THE Starter SHALL NOT use the TypeScript `target` as the browser engine floor.
4. THE Starter SHALL NOT use the TypeScript `target` as the Vite bundle target.
5. THE Starter SHALL build the UI with React 19.
6. THE Starter SHALL build with one Vite configuration file.
7. THE Starter SHALL NOT add a second Vite configuration file.
8. WHEN `TV_PLATFORM` is `tizen` and the Build Env is `dev`, `stg`, or `prod`, THE Starter SHALL use the Tizen App as the Vite root and Rollup input and SHALL write output to `dist/tizen/<build-env>`.
9. WHEN `TV_PLATFORM` is `webos` and the Build Env is `dev`, `stg`, or `prod`, THE Starter SHALL use the WebOS App as the Vite root and Rollup input and SHALL write output to `dist/webos/<build-env>`.
10. THE Starter SHALL NOT use Vite's `--mode` flag to select the platform.
11. THE Starter SHALL set Vite `base` to `./`.
12. THE Starter SHALL set Vite `build.target` to `chrome68`.
13. THE Starter SHALL set Vite `build.cssTarget` to `chrome68`.
14. THE Starter SHALL disable production source maps.
15. THE Starter SHALL NOT use `@vitejs/plugin-legacy`.
16. THE Starter SHALL NOT commit `dist/`, `*.wgt`, or `*.ipk`.
17. WHEN a dev server or a device build starts, THE Starter SHALL set Vite mode to the Build Env.
18. IF the Build Env is not `dev`, `stg`, or `prod`, THEN THE Starter SHALL exit non-zero.
19. THE Starter SHALL set `VITE_APP_ENV` to `dev` in `.env.dev`, to `stg` in `.env.stg`, and to `prod` in `.env.prod`.
20. THE Starter SHALL commit `.env.dev`, `.env.stg`, and `.env.prod`.

### Requirement 4: Chrome 68 polyfills and API floor

**User Story:** As a developer, I want the production bundle to run on Chromium 68, so that webOS TV 5 and Tizen 5.5 still load the shell.

#### Acceptance Criteria

1. THE Tizen App SHALL load the Polyfill Script as a classic script before the ES module entry.
2. THE WebOS App SHALL load the Polyfill Script as a classic script before the ES module entry.
3. THE Polyfill Script SHALL define `Object.fromEntries` when the engine does not provide it.
4. THE Polyfill Script SHALL define `globalThis` when the engine does not provide it.
5. THE Polyfill Script SHALL define `queueMicrotask` when the engine does not provide it.
6. THE Polyfill Script SHALL define `String.prototype.replaceAll` when the engine does not provide it.
7. THE Polyfill Script SHALL define `Array.prototype.flat` when the engine does not provide it.
8. THE Polyfill Script SHALL define `Promise.allSettled` when the engine does not provide it.
9. THE Polyfill Script SHALL comment each polyfilled API with the Chrome version that first shipped it.
10. IF a production render calls a JavaScript API that Chrome 68 does not provide, THEN THE Starter SHALL add that API to the Polyfill Script.
11. THE Starter SHALL NOT call Luna service APIs.
12. THE Starter SHALL NOT call a `webapis` method other than remote-key registration and application exit.
13. THE Tizen manifest `required_version` SHALL be `5.5`.
14. THE WebOS App manifest SHALL NOT declare a minimum webOS version.

### Requirement 5: Platform adapters

**User Story:** As a developer, I want each entry to own its platform global, so that dev and Playwright can run without an SDK and one app cannot call the other platform.

#### Acceptance Criteria

1. THE Platform Interface SHALL expose the platform display name, key registration, and exit.
2. THE Tizen Adapter SHALL declare the `tizen` global only inside the Tizen Adapter module.
3. THE WebOS Adapter SHALL declare the `webOS` global only inside the WebOS Adapter module.
4. THE Shared UI SHALL NOT declare an ambient `tizen` global.
5. THE Shared UI SHALL NOT declare an ambient `webOS` global.
6. WHEN the Tizen App loads and the `tizen` global is present, THE Tizen Adapter SHALL call `tizen.tvinputdevice.registerKey('Back')`.
7. WHEN exit is requested and the `tizen` global is present, THE Tizen Adapter SHALL call `tizen.application.getCurrentApplication().exit()`.
8. WHEN exit is requested and the `webOS` global is present, THE WebOS Adapter SHALL call `webOS.platformBack()`.
9. IF the `tizen` global is absent, THEN THE Tizen Adapter SHALL ignore key registration.
10. IF the `tizen` global is absent, THEN THE Tizen Adapter SHALL ignore exit.
11. IF the `webOS` global is absent, THEN THE WebOS Adapter SHALL ignore key registration.
12. IF the `webOS` global is absent, THEN THE WebOS Adapter SHALL ignore exit.
13. THE Tizen App SHALL display the platform name `Tizen`.
14. THE WebOS App SHALL display the platform name `webOS`.

### Requirement 6: Shell stage

**User Story:** As a TV viewer, I want a single scaled stage with the platform name and two controls, so that I can see which platform is running and move between controls with the remote.

#### Acceptance Criteria

1. THE Shell SHALL render a stage whose layout size is 1920 by 1080 CSS pixels.
2. THE Shell SHALL scale that stage with a CSS transform so the whole stage fits the viewport.
3. WHEN the viewport is 1920 by 1080 CSS pixels, THE Shell SHALL use a scale factor of 1.
4. THE Shell SHALL show two Stage Controls in one horizontal row.
5. WHEN the Shell first renders, THE Focus Controller SHALL focus the first Stage Control.
6. WHEN Enter is pressed on a focused Stage Control, THE Shell SHALL mark that Stage Control as activated.
7. THE Shell SHALL NOT include a home rail.
8. THE Shell SHALL NOT include a video player.
9. THE Shell SHALL NOT include a client-side router.
10. WHERE a client-side router is added later, THE Starter SHALL use memory history or hash history.
11. WHERE a client-side router is added later, THE Starter SHALL NOT use a history mode that requires a server.
12. THE Shell SHALL display the Build Env text `dev`, `stg`, or `prod`.

### Requirement 7: Visual system

**User Story:** As a TV viewer, I want a single readable layout that respects the stricter published TV rule, so that focus, type, and safe area stay consistent on both platforms.

#### Acceptance Criteria

1. THE Visual System SHALL be authored only in `src/shared/ui/tokens.css` for the type-size, focus-contrast, hit-target, and safe-area tokens.
2. THE Visual System SHALL comment each of those four tokens with the published source used to choose it.
3. THE Visual System SHALL inset Shell content by 20 CSS pixels from each stage edge.
4. IF Samsung publishes an inset stricter than 20 CSS pixels, THEN THE Visual System SHALL use that stricter inset instead of 20.
5. THE Visual System SHALL choose the type-size token by the stricter numeric text-size rule published by Samsung or LG for 1920×1080 TV UI.
6. IF neither Samsung nor LG publishes a numeric text-size rule, THEN THE Visual System SHALL set the type-size token to at least 24 CSS pixels and SHALL record that fallback in the token comment.
7. THE Visual System SHALL choose the focus-contrast token by the stricter numeric contrast rule published by Samsung or LG.
8. IF neither Samsung nor LG publishes a numeric focus-contrast rule, THEN THE Visual System SHALL use a contrast ratio of at least 4.5 to 1 between focused text and its background and SHALL record that fallback in the token comment.
9. THE Visual System SHALL choose the hit-target token by the stricter numeric target-size rule published by Samsung or LG.
10. IF neither Samsung nor LG publishes a numeric target-size rule, THEN THE Visual System SHALL size each focusable control to at least 48 CSS pixels on its shorter side and SHALL record that fallback in the token comment.
11. THE Visual System SHALL NOT depend on Tailwind.
12. THE Visual System SHALL NOT depend on a third-party UI component kit.
13. THE Starter SHALL NOT depend on Enact.
14. THE Starter SHALL NOT depend on Samsung CAPH.
15. THE Visual System SHALL use system fonts only.
16. THE Visual System SHALL NOT bundle a web font.
17. THE Visual System SHALL express lengths with `px` and spacing with margins.
18. THE Visual System SHALL NOT author `:focus-visible`.
19. THE Visual System SHALL NOT author flex or grid `gap`.
20. THE Visual System SHALL NOT author `aspect-ratio`.
21. THE Visual System SHALL NOT author `:is` or `:where`.
22. THE Visual System SHALL NOT author `clamp`.
23. THE Visual System SHALL NOT author the `inset` shorthand.
24. THE Visual System SHALL NOT author `dvh`, `svh`, or `lvh`.

### Requirement 8: Focus and remote keys

**User Story:** As a TV viewer, I want one focus ring driven by the remote, so that I can reach every control with the direction keys.

#### Acceptance Criteria

1. THE Focus Controller SHALL keep at most one control focused.
2. THE Focus Controller SHALL mark the focused control with a `data-focused` attribute.
3. THE Focus Controller SHALL draw the focus ring from the `data-focused` attribute.
4. THE Focus Controller SHALL NOT use `:focus-visible` for the focus ring.
5. WHILE the Exit Confirmation is closed, WHEN Left is pressed, THE Focus Controller SHALL move focus to the previous Stage Control.
6. WHILE the Exit Confirmation is closed, WHEN Right is pressed, THE Focus Controller SHALL move focus to the next Stage Control.
7. WHEN Up is pressed, THE Focus Controller SHALL keep the current focus.
8. WHEN Down is pressed, THE Focus Controller SHALL keep the current focus.
9. THE Focus Controller SHALL NOT move focus diagonally between controls.
10. WHEN a pointer hovers a control in the WebOS App, THE Focus Controller SHALL set `data-focused` on that control.
11. THE Focus Controller SHALL listen for remote keys on `window`.
12. THE Starter SHALL treat Left as key code 37, Up as key code 38, Right as key code 39, and Down as key code 40.
13. THE Starter SHALL treat Enter as key code 13.
14. THE Starter SHALL treat Back as key code 10009 in the Tizen App.
15. THE Starter SHALL treat Back as key code 461 in the WebOS App.

### Requirement 9: Back and exit

**User Story:** As a TV viewer, I want Back to ask before leaving, so that I do not exit the app by accident.

#### Acceptance Criteria

1. WHILE the Exit Confirmation is closed, WHEN Back is pressed, THE Back Controller SHALL open the Exit Confirmation.
2. THE Exit Confirmation SHALL offer a Stay action and an Exit action.
3. WHILE the Exit Confirmation is open, WHEN Left or Right is pressed, THE Focus Controller SHALL move focus only between Stay and Exit.
4. WHEN Enter is pressed on Exit, THE Back Controller SHALL request platform exit.
5. WHEN Enter is pressed on Stay, THE Back Controller SHALL close the Exit Confirmation.
6. WHILE the Exit Confirmation is open, WHEN Back is pressed, THE Back Controller SHALL close the Exit Confirmation.
7. WHILE the Exit Confirmation is open, WHEN Back is pressed, THE Back Controller SHALL NOT request platform exit.
8. THE Tizen manifest SHALL include the privilege `http://tizen.org/privilege/tv.inputdevice`.
9. THE WebOS App manifest SHALL set `disableBackHistoryAPI` to true.

### Requirement 10: Package identity

**User Story:** As a developer, I want fixed official manifest layouts, so that both CLIs package the same shell with the versions and icons each store expects.

#### Acceptance Criteria

1. THE Tizen manifest package id SHALL be the 10-character value `stvstarter`.
2. THE Tizen application id SHALL be `stvstarter.Starter`.
3. THE Tizen manifest content source SHALL be `index.html`.
4. THE Tizen icon SHALL be 117 by 117 pixels.
5. THE webOS application id SHALL be `com.smarttv.starter`.
6. THE webOS manifest `main` SHALL be `index.html`.
7. THE webOS icon SHALL be 80 by 80 pixels.
8. THE webOS large icon SHALL be 130 by 130 pixels.
9. THE WebOS App SHALL load `webOSTV.js` as a classic script.
10. THE WebOS App SHALL NOT load `webOSTV.js` as an ES module.
11. THE Tizen App SHALL NOT load `webOSTV.js`.
12. THE Starter SHALL record the `webOSTV.js` upstream URL, version, and sha256 in `platforms/webos/webOSTV.SOURCE`.
13. THE vendored `webOSTV.js` SHALL match the sha256 recorded in `platforms/webos/webOSTV.SOURCE`.
14. THE vendored `webOSTV.js` SHALL be the webOS TV library supported from webOS TV 4.0 upward.
15. WHEN a Tizen build copies the manifest, THE Starter SHALL set the Tizen manifest version to the `package.json` version.
16. WHEN a webOS build copies the manifest, THE Starter SHALL set the webOS manifest version to the `package.json` version.
17. WHEN a Tizen build finishes compiling, THE Starter SHALL copy the Tizen manifest and the Tizen icon into `dist/tizen/<build-env>`.
18. WHEN a webOS build finishes compiling, THE Starter SHALL copy the webOS manifest, both webOS icons, and `webOSTV.js` into `dist/webos/<build-env>`.
19. WHEN the Build Env is `dev`, THE Starter SHALL set the packaged app title to `Smart TV Starter DEV`.
20. WHEN the Build Env is `stg`, THE Starter SHALL set the packaged app title to `Smart TV Starter STG`.
21. WHEN the Build Env is `prod`, THE Starter SHALL set the packaged app title to `Smart TV Starter`.

### Requirement 11: Engine scan and manifest check

**User Story:** As a developer, I want the production build to fail on unsupported syntax and wrong manifests, so that a green build is safe to install on a 2020 TV.

#### Acceptance Criteria

1. WHEN the Engine Scan reads an emitted JavaScript file, THE Engine Scan SHALL reject the file if it is not valid ES2019.
2. WHEN emitted JavaScript contains optional chaining, THE Engine Scan SHALL fail the build.
3. WHEN emitted JavaScript contains nullish coalescing, THE Engine Scan SHALL fail the build.
4. WHEN emitted JavaScript contains logical assignment, THE Engine Scan SHALL fail the build.
5. THE Engine Scan SHALL allow BigInt literals.
6. IF the production JavaScript transform reports that it cannot lower a syntax construct to `chrome68`, THEN THE Starter SHALL fail the build.
7. WHEN an emitted stylesheet contains `:focus-visible`, THE Engine Scan SHALL fail the build.
8. WHEN an emitted stylesheet contains flex or grid `gap`, THE Engine Scan SHALL fail the build.
9. WHEN an emitted stylesheet contains `aspect-ratio`, THE Engine Scan SHALL fail the build.
10. WHEN an emitted stylesheet contains `:is` or `:where`, THE Engine Scan SHALL fail the build.
11. WHEN an emitted stylesheet contains `clamp`, THE Engine Scan SHALL fail the build.
12. WHEN an emitted stylesheet contains the `inset` shorthand, THE Engine Scan SHALL fail the build.
13. WHEN an emitted stylesheet contains `dvh`, `svh`, or `lvh`, THE Engine Scan SHALL fail the build.
14. WHEN the Manifest Check runs, THE Manifest Check SHALL fail the build if any copied manifest, icon dimension, version, privilege, or `webOSTV.js` hash violates the package-identity rules.
15. WHEN built HTML references an asset URL that starts with `/assets/`, THE Manifest Check SHALL fail the build.
16. THE Starter SHALL emit built asset URLs that resolve relative to the HTML file.
17. IF `dist/webos/dev`, `dist/webos/stg`, or `dist/webos/prod` contains the text `tizen.`, THEN THE Manifest Check SHALL fail the build.
18. IF `dist/tizen/dev`, `dist/tizen/stg`, or `dist/tizen/prod` contains the text `webOS`, THEN THE Manifest Check SHALL fail the build.
19. WHEN the Manifest Check inspects built webOS HTML, THE Manifest Check SHALL fail the build if `webOSTV.js` is not loaded as a classic script.
20. WHEN the Manifest Check inspects built Tizen HTML, THE Manifest Check SHALL fail the build if that HTML references `webOSTV.js`.

### Requirement 12: Dev, build, package, and install scripts

**User Story:** As a developer, I want scripts that build in CI and package only when the CLIs and device names are present, so that a missing SDK fails with the official install steps instead of a guessed path.

#### Acceptance Criteria

1. WHEN `dev:tizen` runs, THE Starter SHALL start the Vite dev server for the Tizen App in Build Env `dev`.
2. WHEN `dev:webos` runs, THE Starter SHALL start the Vite dev server for the WebOS App in Build Env `dev`.
3. WHEN `build:tizen` runs, THE Starter SHALL produce `dist/tizen/dev`, `dist/tizen/stg`, and `dist/tizen/prod`, then run the Engine Scan and the Manifest Check on each output.
4. WHEN `build:webos` runs, THE Starter SHALL produce `dist/webos/dev`, `dist/webos/stg`, and `dist/webos/prod`, then run the Engine Scan and the Manifest Check on each output.
5. WHEN `build` runs, THE Starter SHALL produce all six platform and Build Env outputs, then run the Engine Scan and the Manifest Check on each output.
6. THE Starter SHALL NOT run the Package Script from `build`.
7. THE Starter SHALL NOT run the Install Script from `build`.
8. WHEN `package:tizen` runs and the `tizen` CLI is present, THE Package Script SHALL run `tizen package` on `dist/tizen/<build-env>`, using `TV_ENV` or `prod` when `TV_ENV` is unset.
9. WHEN `package:webos` runs and `ares-package` is present, THE Package Script SHALL run `ares-package` on `dist/webos/<build-env>`, using `TV_ENV` or `prod` when `TV_ENV` is unset.
10. WHEN `install:tizen` runs and the `tizen` CLI is present, THE Install Script SHALL install the Tizen package built for that Build Env onto the device named by `TIZEN_DEVICE`.
11. WHEN `install:webos` runs and `ares-install` is present, THE Install Script SHALL install the webOS package built for that Build Env onto the device named by `WEBOS_DEVICE`.
12. THE Starter SHALL document `TV_PLATFORM`, `TV_ENV`, `TIZEN_DEVICE`, `WEBOS_DEVICE`, and `TIZEN_SECURITY_PROFILE` in `.env.example`.
13. THE Package Script SHALL NOT embed a device name or a security-profile name.
14. THE Install Script SHALL NOT embed a device name or a security-profile name.
15. IF `install:tizen` runs and `TIZEN_DEVICE` is unset, THEN THE Install Script SHALL exit non-zero.
16. IF `install:webos` runs and `WEBOS_DEVICE` is unset, THEN THE Install Script SHALL exit non-zero.
17. IF the `tizen` executable is missing, THEN THE Package Script SHALL exit non-zero.
18. IF the `tizen` executable is missing, THEN THE Package Script SHALL print the official Tizen Studio install steps.
19. IF the `tizen` executable is missing, THEN THE Install Script SHALL exit non-zero.
20. IF the `tizen` executable is missing, THEN THE Install Script SHALL print the official Tizen Studio install steps.
21. IF `ares-package` is missing, THEN THE Package Script SHALL exit non-zero.
22. IF `ares-package` is missing, THEN THE Package Script SHALL print the official webOS CLI install steps.
23. IF `ares-install` is missing, THEN THE Install Script SHALL exit non-zero.
24. IF `ares-install` is missing, THEN THE Install Script SHALL print the official webOS CLI install steps.
25. IF the `tizen` CLI is present and `TIZEN_SECURITY_PROFILE` is unset, THEN THE Package Script SHALL exit non-zero for `package:tizen`.
26. IF the `tizen` CLI is present and `TIZEN_SECURITY_PROFILE` is unset, THEN THE Package Script SHALL print the Tizen certificate steps for `package:tizen`.
27. IF the `tizen` CLI is present and `TIZEN_SECURITY_PROFILE` is not listed by `tizen security-profiles list`, THEN THE Package Script SHALL exit non-zero for `package:tizen`.
28. IF the `tizen` CLI is present and `TIZEN_SECURITY_PROFILE` is not listed by `tizen security-profiles list`, THEN THE Package Script SHALL print the Tizen certificate steps for `package:tizen`.
29. IF the `tizen` CLI is present and `TIZEN_SECURITY_PROFILE` is unset, THEN THE Install Script SHALL exit non-zero for `install:tizen`.
30. IF the `tizen` CLI is present and `TIZEN_SECURITY_PROFILE` is not listed by `tizen security-profiles list`, THEN THE Install Script SHALL exit non-zero for `install:tizen`.
31. THE Starter SHALL NOT run the Package Script or the Install Script from the Unit Suite.
32. THE Starter SHALL NOT run the Package Script or the Install Script from the End-to-End Suite.
33. WHEN `build:tizen:dev` runs, THE Starter SHALL produce only `dist/tizen/dev` and run the Engine Scan and the Manifest Check on that output.
34. WHEN `build:tizen:stg` runs, THE Starter SHALL produce only `dist/tizen/stg` and run the Engine Scan and the Manifest Check on that output.
35. WHEN `build:tizen:prod` runs, THE Starter SHALL produce only `dist/tizen/prod` and run the Engine Scan and the Manifest Check on that output.
36. WHEN `build:webos:dev` runs, THE Starter SHALL produce only `dist/webos/dev` and run the Engine Scan and the Manifest Check on that output.
37. WHEN `build:webos:stg` runs, THE Starter SHALL produce only `dist/webos/stg` and run the Engine Scan and the Manifest Check on that output.
38. WHEN `build:webos:prod` runs, THE Starter SHALL produce only `dist/webos/prod` and run the Engine Scan and the Manifest Check on that output.
39. WHEN `dev:tizen:stg` runs, THE Starter SHALL start the Tizen dev server in Build Env `stg`.
40. WHEN `dev:tizen:prod` runs, THE Starter SHALL start the Tizen dev server in Build Env `prod`.
41. WHEN `dev:webos:stg` runs, THE Starter SHALL start the webOS dev server in Build Env `stg`.
42. WHEN `dev:webos:prod` runs, THE Starter SHALL start the webOS dev server in Build Env `prod`.
43. IF `TV_ENV` is set to a value other than `dev`, `stg`, or `prod`, THEN THE Package Script SHALL exit non-zero.
44. IF `TV_ENV` is set to a value other than `dev`, `stg`, or `prod`, THEN THE Install Script SHALL exit non-zero.

### Requirement 13: Automated tests

**User Story:** As a developer, I want unit tests and one Playwright spec on both dev servers, so that focus, Back, and the platform stubs are checked without a TV.

#### Acceptance Criteria

1. WHEN `test` runs, THE Unit Suite SHALL execute on Vitest.
2. THE Unit Suite SHALL verify Left and Right move focus along the Stage Control row.
3. THE Unit Suite SHALL verify Up and Down do not move focus.
4. THE Unit Suite SHALL verify Back opens the Exit Confirmation and a second Back closes it without exit.
5. THE Unit Suite SHALL verify Enter on Exit requests platform exit and Enter on Stay does not.
6. THE Unit Suite SHALL verify Tizen Back is key code 10009 and webOS Back is key code 461.
7. THE Unit Suite SHALL verify the arrow key codes are 37, 38, 39, and 40, and Enter is key code 13.
8. THE Unit Suite SHALL verify that only an `x.y.z` version string is accepted.
9. THE Unit Suite SHALL verify that the Tizen package id is exactly 10 characters.
10. WHEN `test:e2e` runs, THE End-to-End Suite SHALL run one spec against the Tizen dev server and the webOS dev server.
11. THE End-to-End Suite SHALL set the browser viewport to 1920 by 1080.
12. THE End-to-End Suite SHALL run in current Playwright Chromium.
13. WHEN the End-to-End Suite simulates Back, THE End-to-End Suite SHALL dispatch key code 10009 for the Tizen App and key code 461 for the WebOS App.
14. THE End-to-End Suite SHALL NOT simulate Back with `keyboard.press`.
15. THE End-to-End Suite SHALL stub `window.tizen` before the Tizen App loads.
16. THE End-to-End Suite SHALL stub `window.webOS` before the WebOS App loads.
17. THE End-to-End Suite SHALL assert the visible platform name.
18. THE End-to-End Suite SHALL assert that direction keys move the `data-focused` attribute.
19. THE End-to-End Suite SHALL assert that Back opens the Exit Confirmation.
20. THE End-to-End Suite SHALL assert that the Tizen stub received `registerKey('Back')`.
21. THE End-to-End Suite SHALL assert that confirming Exit calls the stubbed platform exit.
22. THE End-to-End Suite SHALL assert that pointer hover moves `data-focused` on the WebOS App.
23. THE End-to-End Suite SHALL NOT use screenshot baselines.
24. THE End-to-End Suite SHALL NOT launch an emulator virtual machine or a developer-mode TV.
25. THE End-to-End Suite SHALL assert that the visible Build Env is `dev`.

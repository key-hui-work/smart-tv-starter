# Design Document

## Overview

The starter is one npm package. Two app entries, `src/apps/tizen` and `src/apps/webos`, render the same React 19 shell and each pass their own platform adapter. Vite 8 builds one platform and one Build Env at a time into `dist/<platform>/<env>` with `base: './'`, `build.target: 'chrome68'`, and `build.cssTarget: 'chrome68'`. The Build Env is `dev`, `stg`, or `prod`. A follow-on copy step adds the official manifest, icons, and, for webOS, vendored `webOSTV.js`, then an engine scan and a manifest check gate every output.

The shell is a 1920×1080 stage scaled to the viewport, two focusable controls, and a Back-driven exit confirmation. Focus and Back are pure reducers. Adapters talk to `tizen` or `webOS` and no-op when the global is missing, so Vitest and Playwright run without a TV SDK. Packaging and install stay opt-in and call the vendor CLIs only when they exist.

## Key Decisions

1. **Vite 8 input field.** Requirements 3.8 and 3.9 call the HTML entry the Rollup input. Vite 8.4.2 bundles with Rolldown and deprecates `build.rollupOptions` as an alias of `build.rolldownOptions`. The config sets `root` to the app directory and `build.rolldownOptions.input` to that app's `index.html`. `build.rollupOptions` is not used.
2. **Chrome 68 is an explicit override.** Vite 8's default `build.target` is Baseline Widely Available as of 2026-01-01, which is Chrome 111. That default cannot run on webOS TV 5. `build.target` and `build.cssTarget` are both `chrome68`. Oxc lowers syntax only. Missing APIs stay in `src/polyfills.js`.
3. **TypeScript target is not the engine floor.** `tsconfig.json` uses `strict` and `noEmit`. `target` is `ESNext` and `lib` includes `ES2022` and `DOM` so authors are not blocked on types. The bundle target remains `chrome68`.
4. **No legacy plugin and no modulepreload polyfill.** Chrome 68 already has ES modules, dynamic `import`, and `import.meta`. `@vitejs/plugin-legacy` is not installed. `build.modulePreload.polyfill` is `false` so Vite does not inject its modulepreload runtime. `build.sourcemap` is `false`. `build.cssMinify` stays the Vite 8 default, Lightning CSS, constrained by `cssTarget: 'chrome68'`.
5. **Platform and Build Env are separate.** `TV_PLATFORM` selects `tizen` or `webos`. Vite `--mode` selects the Build Env: `dev`, `stg`, or `prod`. Mode is never the platform. An unset or other platform fails config load. An unset build defaults to `dev` for the dev server and to all three envs for `build:tizen` and `build:webos`. `package:*` and `install:*` use `TV_ENV`, and default to `prod` when it is unset.
6. **All three device builds are Chrome 68 packages.** `vite build --mode dev|stg|prod` still runs as a production Node build, so each output is minified, source maps stay off, and the engine scan and manifest check run. The names `dev` and `stg` are not Vite's `development` mode and do not skip the engine floor. The Vite dev server is the only unminified run.
7. **Engine scan allows BigInt and rejects newer syntax by AST, not by `ecmaVersion: 2019`.** Acorn's ES2019 mode rejects BigInt literals, which Chrome 68 accepts. The scan parses with Acorn `ecmaVersion: 2021` and `sourceType: 'module'`, then fails the file on optional chaining (`ChainExpression`), nullish coalescing (`??`), logical assignment (`&&=`, `||=`, `??=`), numeric separators, or a parse error. BigInt literals stay legal.
8. **Vendored `webOSTV.js` is hash-locked, not rewritten.** The file is the LG library documented for webOS TV 4.0 and later. `platforms/webos/webOSTV.SOURCE` stores the upstream URL, version, and sha256. The manifest check hashes the vendored file. The engine scan also parses it. If a newer upstream file is not ES2019-plus-BigInt under decision 7, vendor an older 4.0-compatible build that passes the scan.
9. **Token numbers use the published rule, then the approved fallback.** LG's overscan guide is a 20px margin and Samsung publishes no stricter inset, so `--safe-area` is `20px`. Neither the Samsung TV UX checklist nor the LG webOS design principles publish a numeric 1080p type size, focus contrast, or hit target. The fallbacks are `--type-size: 24px`, focused text `#ffffff` on `#003366` (about 8.3:1, above the 4.5:1 floor), and `--hit-target: 48px`. Each token's comment cites the source or states the fallback. Spacing is margin and `px` only.
10. **Focus is one-dimensional and clamped.** Stage controls are a row of two. Dialog actions are a row of Stay then Exit. Up and Down do nothing. Left and Right clamp at the ends. There is no wrap and no diagonal move.
11. **One reducer owns Back and focus.** `reduceShell` is the state machine both the React shell and the tests call. The window `keydown` listener reads `keyCode`, because TV Back is not a standard `KeyboardEvent.key`.
12. **Property tests use fast-check.** Pure functions (reducer, scale, version grammar, polyfill oracles, scanners, version injection, sha256) get fast-check properties of at least 100 runs. UI wiring, CLI exits, manifests, and Playwright stay example or integration tests.
13. **Polyfill is a classic script outside the module graph.** `src/polyfills.js` is copied to `dist/<platform>/<env>/polyfills.js` and served by the dev server. Each `index.html` loads it with a classic `<script>` before the module entry. It is not an ES module import, so it runs before React.
14. **Package ids do not change per env.** Tizen stays `stvstarter` and webOS stays `com.smarttv.starter`, so installing `stg` replaces `prod` on a device. The launcher title and the on-screen Build Env are what differ: `Smart TV Starter DEV`, `Smart TV Starter STG`, and `Smart TV Starter`.

## Architecture

```mermaid
flowchart LR
  subgraph sources [Sources]
    shared["src/shared ui + platform types"]
    tizenApp["src/apps/tizen"]
    webosApp["src/apps/webos"]
    tizenAdapter["platform/tizen.ts"]
    webosAdapter["platform/webos.ts"]
  end
  shared --> tizenApp
  shared --> webosApp
  tizenAdapter --> tizenApp
  webosAdapter --> webosApp
  tizenApp --> vite["vite.config.ts chrome68 base ./"]
  webosApp --> vite
  vite --> distT["dist/tizen/dev stg prod"]
  vite --> distW["dist/webos/dev stg prod"]
  assets["manifests icons webOSTV.js version inject"] --> distT
  assets --> distW
  distT --> scan["engine scan and manifest check"]
  distW --> scan
  distT --> wgt["tizen package .wgt"]
  distW --> ipk["ares-package .ipk"]
  wgt --> tizenDev["tizen install"]
  ipk --> webosDev["ares-install"]
```

`TV_PLATFORM=tizen|webos` selects the Vite root and the HTML input. The Build Env selects `--mode` and `dist/<platform>/<env>`. `build:tizen` and `build:webos` each produce `dev`, `stg`, and `prod`. `build` produces all six and stops on the first non-zero check. `package:*` and `install:*` are not called by `build`, `test`, or `test:e2e`.

## Components and Interfaces

### Source layout

```
package.json
package-lock.json
tsconfig.json
vite.config.ts
vitest.config.ts
playwright.config.ts
eslint.config.js
.env.example
.env.dev
.env.stg
.env.prod
src/polyfills.js
src/shared/platform/types.ts
src/shared/platform/tizen.ts
src/shared/platform/webos.ts
src/shared/ui/Shell.tsx
src/shared/ui/shellState.ts
src/shared/ui/keys.ts
src/shared/ui/scale.ts
src/shared/ui/tokens.css
src/apps/tizen/index.html
src/apps/tizen/main.tsx
src/apps/webos/index.html
src/apps/webos/main.tsx
platforms/tizen/config.xml
platforms/tizen/icon.png
platforms/webos/appinfo.json
platforms/webos/icon.png
platforms/webos/largeIcon.png
platforms/webos/webOSTV.js
platforms/webos/webOSTV.SOURCE
scripts/build.mjs
scripts/package.mjs
scripts/install.mjs
scripts/check-engine.mjs
scripts/check-manifests.mjs
scripts/lib.mjs
tests/unit/
tests/e2e/shell.spec.ts
```

`shellState.ts` holds the reducer the plan split across `focus.ts` and `back.ts`. One module avoids a cycle between focus and Back. `keys.ts` and `scale.ts` stay separate. ESLint zones replace a second focus file as the boundary mechanism.

`scripts/lib.mjs` holds pure helpers imported by the CLI scripts and by Vitest: version grammar, manifest version rewrite, PNG IHDR read, sha256 compare, JavaScript scan, CSS scan, asset-URL scan, and CLI-presence messages. Each `scripts/*.mjs` CLI calls `main()` only when executed directly.

### Toolchain files

`package.json` scripts forward into those files, except the dev servers, which only set the env var and start Vite:

| Script | Command |
| --- | --- |
| `dev:tizen` | `TV_PLATFORM=tizen vite --mode dev` |
| `dev:tizen:stg` | `TV_PLATFORM=tizen vite --mode stg` |
| `dev:tizen:prod` | `TV_PLATFORM=tizen vite --mode prod` |
| `dev:webos` | `TV_PLATFORM=webos vite --mode dev` |
| `dev:webos:stg` | `TV_PLATFORM=webos vite --mode stg` |
| `dev:webos:prod` | `TV_PLATFORM=webos vite --mode prod` |
| `build:tizen:dev` | `node scripts/build.mjs tizen dev` |
| `build:tizen:stg` | `node scripts/build.mjs tizen stg` |
| `build:tizen:prod` | `node scripts/build.mjs tizen prod` |
| `build:tizen` | `node scripts/build.mjs tizen all` |
| `build:webos:dev` | `node scripts/build.mjs webos dev` |
| `build:webos:stg` | `node scripts/build.mjs webos stg` |
| `build:webos:prod` | `node scripts/build.mjs webos prod` |
| `build:webos` | `node scripts/build.mjs webos all` |
| `build` | `node scripts/build.mjs all all` |
| `test` | `vitest run` |
| `test:e2e` | `playwright test` |
| `package:tizen` | `node scripts/package.mjs tizen` |
| `package:webos` | `node scripts/package.mjs webos` |
| `install:tizen` | `node scripts/install.mjs tizen` |
| `install:webos` | `node scripts/install.mjs webos` |

`engines.node` is `^20.19.0 || >=22.12.0`. Dependencies are React 19 and React DOM 19. Dev dependencies are Vite 8, `@vitejs/plugin-react`, TypeScript, Vitest, Playwright, fast-check, Acorn, ESLint, and `typescript-eslint`. npm is the only package manager. There are no workspaces and no Turborepo. `.gitignore` ignores `dist/`, `*.wgt`, and `*.ipk`. It ignores `.env.*` except `.env.example`, `.env.dev`, `.env.stg`, and `.env.prod`.

`tsconfig.json` sets `strict`, `noEmit`, `jsx: react-jsx`, `moduleResolution: bundler`, `target: ESNext`, and `lib: ["ES2022", "DOM"]`. It includes `src`, `tests`, and `vite.config.ts`.

### Vite configuration

`vite.config.ts` reads `process.env.TV_PLATFORM` and the Vite mode.

- `tizen`: `root` is `src/apps/tizen`, input is `src/apps/tizen/index.html`, `outDir` is `dist/tizen/<mode>`.
- `webos`: `root` is `src/apps/webos`, input is `src/apps/webos/index.html`, `outDir` is `dist/webos/<mode>`.
- Mode must be `dev`, `stg`, or `prod`. Anything else throws before the dev server or build starts.
- A platform other than `tizen` or `webos` throws the same way.

Committed env files:

```
.env.dev    VITE_APP_ENV=dev
.env.stg    VITE_APP_ENV=stg
.env.prod   VITE_APP_ENV=prod
```

Vite loads the file that matches `--mode`. `import.meta.env.MODE` and `import.meta.env.VITE_APP_ENV` are both that Build Env. Shared settings: `envDir` is the repository root, `base` is `./`, `build.emptyOutDir` is true for that env directory only, `build.sourcemap` is false, `build.target` and `build.cssTarget` are `chrome68`, `build.modulePreload` is `{ polyfill: false }`, and the React plugin is enabled. A small plugin serves `src/polyfills.js` at `./polyfills.js` in the dev server and emits that file into `outDir` on build.

The custom logger passed to `build()` treats a warning as fatal when its text says Oxc could not transpile or lower a feature. `scripts/build.mjs` then exits non-zero.

### Platform interface and adapters

```ts
export type Platform = {
  name: 'Tizen' | 'webOS'
  registerKeys(): void
  exit(): void
}
```

`src/apps/tizen/main.tsx` calls `registerKeys()` then renders `<Shell platform={tizenPlatform} />`. The webOS entry does the same with `webosPlatform`. Shared UI accepts `platform: Platform` and does not import either adapter module.

`tizen.ts` defines a local `TizenGlobal` type and reads `globalThis.tizen` through a narrow cast inside that file. There is no `declare global` and no `interface Window` anywhere under `src`. When `tizen` is present, `registerKeys` calls `tizen.tvinputdevice.registerKey('Back')` and `exit` calls `tizen.application.getCurrentApplication().exit()`. When it is absent, both methods return.

`webos.ts` is the same shape for `webOS`. `exit` calls `webOS.platformBack()`. `registerKeys` is a no-op even when `webOS` is present, because webOS delivers Back without a registration call. `disableBackHistoryAPI` lives in `appinfo.json`, not in the adapter.

No source file calls Luna, `webOS.service.request`, or `webapis` other than the Tizen key and exit calls above.

ESLint `no-restricted-paths` zones:

- `src/shared` cannot import `src/apps`.
- `src/shared/ui` cannot import `src/shared/platform/tizen.ts` or `webos.ts`.
- `src/apps/tizen` cannot import `webos.ts` or `src/apps/webos`.
- `src/apps/webos` cannot import `tizen.ts` or `src/apps/tizen`.

A `no-restricted-syntax` rule flags `TSModuleDeclaration` with the name `global` and `TSInterfaceDeclaration` named `Window` under `src`.

### Shell

`Shell` renders a viewport and a stage. The stage box is `1920px` by `1080px`. An inner content box is `1880px` by `1040px` with `margin: 20px`, which is the safe area. The stage shows the platform `name`, the Build Env text (`dev`, `stg`, or `prod`), then a row of two buttons labeled `Primary` and `Secondary`. The env text is not a third focusable control. It reads `import.meta.env.VITE_APP_ENV`.

```ts
export type KeyName = 'Left' | 'Right' | 'Up' | 'Down' | 'Enter' | 'Back'

export type ShellState = {
  zone: 'stage' | 'dialog'
  stageIndex: number
  dialogIndex: number
  activatedStage: 0 | 1 | null
  exitRequested: boolean
}

export const initialShellState: ShellState = {
  zone: 'stage',
  stageIndex: 0,
  dialogIndex: 0,
  activatedStage: null,
  exitRequested: false,
}

export function reduceShell(state: ShellState, key: KeyName): ShellState
export function focusFromHover(state: ShellState, zone: 'stage' | 'dialog', index: number): ShellState
```

`reduceShell` rules:

- Left and Right change `stageIndex` when `zone` is `stage`, and `dialogIndex` when `zone` is `dialog`. The index clamps to `0..1`. Up and Down return the same index and zone.
- Enter on the stage sets `activatedStage` to `stageIndex`. The button renders `data-activated="true"` when it matches.
- Back on the stage sets `zone` to `dialog`.
- The dialog renders two buttons, `Stay` (`dialogIndex` 0) and `Exit` (`dialogIndex` 1). Left and Right move only between those indexes.
- Enter on Stay sets `zone` back to `stage` and does not set `exitRequested`.
- Enter on Exit sets `exitRequested` to true.
- Back while the dialog is open sets `zone` to `stage` and leaves `exitRequested` false.
- The React effect that sees `exitRequested` calls `platform.exit()` once.

`focusFromHover` sets the index in the given zone and is wired only by the webOS entry, via `onMouseEnter` on each control. Both platforms render the focus ring from `[data-focused="true"]` on the control whose index matches the active zone. At most one control has that attribute.

`keys.ts` maps key codes `37`, `38`, `39`, `40`, `13`, and the platform Back code. Tizen Back is `10009`. webOS Back is `461`. The listener is `window` `keydown`. It calls `preventDefault` for mapped codes. Unmapped codes are ignored.

`scale.ts`:

```ts
export function stageScale(width: number, height: number): number {
  return Math.min(width / 1920, height / 1080)
}
```

The shell writes the result to the stage's CSS transform on resize and on first paint: `transform: scale(<n>)` with `transform-origin: top left`. At 1920×1080 the value is `1`. Non-positive or non-finite input is not part of the function's domain. The viewport listener ignores those.

There is no router, no home rail, and no video element. A later router, if added, must use memory or hash history. This design does not add one.

### Visual tokens

`src/shared/ui/tokens.css` is the only place the four tokens are defined:

```css
:root {
  /* Neither the Samsung TV UX checklist nor the LG webOS design principles
     publish a numeric 1080p text size. Fallback floor, requirement 7.6. */
  --type-size: 24px;
  /* Neither publishes a numeric focus-contrast ratio. Fallback is 4.5:1.
     #ffffff on #003366 is about 8.3:1. Requirement 7.8. */
  --focus-text: #ffffff;
  --focus-bg: #003366;
  /* Neither publishes a numeric target size. Fallback shorter side, requirement 7.10. */
  --hit-target: 48px;
  /* LG webOS overscan guide: 20px margin.
     https://webostv.developer.lge.com/develop/guides/overscan
     Samsung publishes no stricter inset. */
  --safe-area: 20px;
}
```

Controls use `min-width` and `min-height` of `var(--hit-target)`, `font-size: var(--type-size)`, and `font-family: sans-serif`. The gap between the two stage buttons is a `margin-right: 24px` on the first button, not the `gap` property. `[data-focused="true"]` sets color and background from the focus tokens and a `4px` solid outline. `:focus-visible` is not used. The file does not use `aspect-ratio`, `:is`, `:where`, `clamp`, `inset`, `dvh`, `svh`, `lvh`, flex `gap`, or grid `gap`. No web font is loaded. Tailwind, Enact, CAPH, and other UI kits are not dependencies.

### Polyfills

`src/polyfills.js` is a classic script. Each block checks `typeof` before assigning, and a comment names the Chrome version that shipped the API:

| API | Chrome |
| --- | --- |
| `Object.fromEntries` | 73 |
| `globalThis` | 71 |
| `queueMicrotask` | 71 |
| `Promise.allSettled` | 76 |
| `String.prototype.replaceAll` | 85 |
| `Array.prototype.flat` | 69 |

`flat` implements the standard depth argument. `replaceAll` implements a string search literally and a global regexp search. `fromEntries` copies own enumerable string-keyed entries. `allSettled` preserves order and never rejects. The implementations follow the ECMAScript behavior those Chrome versions shipped, not a subset that only satisfies one fixture.

`check-engine.mjs` also scans emitted app JavaScript for a denylist of callees Chrome 68 lacks (`fromEntries`, `globalThis`, `queueMicrotask`, `replaceAll`, `flat`, `flatMap`, `allSettled`, `any`, `matchAll`, `at`, `findLast`, `hasOwn`, `structuredClone`, `replaceChildren`, `randomUUID`). A hit is allowed only when `src/polyfills.js` defines that name. New hits are added to the polyfill with a Chrome version comment. This is the standing check for requirement 4.10.

### Manifests and assets

Tizen `platforms/tizen/config.xml`:

- `widget` `version` is rewritten at copy time.
- `tizen:application` `id` is `stvstarter.Starter`, `package` is `stvstarter`, `required_version` is `5.5`.
- `content` `src` is `index.html`.
- `icon` `src` is `icon.png`.
- `tizen:privilege` `name` is `http://tizen.org/privilege/tv.inputdevice`.
- `tizen:profile` `name` is `tv-samsung`.
- `name` is `Smart TV Starter DEV`, `Smart TV Starter STG`, or `Smart TV Starter`, chosen from the Build Env at copy time. The package id stays `stvstarter`.

webOS `platforms/webos/appinfo.json`:

- `id` is `com.smarttv.starter`.
- `version` is rewritten at copy time.
- `type` is `web`.
- `main` is `index.html`.
- `icon` is `icon.png`.
- `largeIcon` is `largeIcon.png`.
- `disableBackHistoryAPI` is `true`.
- There is no minimum-OS field.
- `title` uses the same three Build Env titles as the Tizen `name`. The application id stays `com.smarttv.starter`.

Source manifests may carry `0.0.0` and a placeholder title. `withManifestVersion` writes `package.json`'s `version` into the copy under `dist/<platform>/<env>`. The copy step also writes the Build Env title. The Tizen icon is 117×117. The webOS icon is 80×80 and the large icon is 130×130. All three are committed PNGs. The checker reads width and height as big-endian uint32 at file offsets 16 and 20, which is the IHDR payload.

`webOSTV.SOURCE` is three lines: `url`, `version`, `sha256`. The build copies `webOSTV.js` next to the webOS `index.html`. The webOS HTML contains `<script src="./webOSTV.js"></script>` before the module entry and after the polyfill. The Tizen HTML does not. In dev the webOS script 404s until the file is copied beside the served root. Playwright installs its stub before page scripts, so a missing or later library file must not be required for the stub. The built output is what the manifest check reads.

`isReleaseVersion` accepts only `^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$`. Leading zeros are rejected. That is the `x.y.z` rule used for `package.json` and both manifests.

### Build, engine scan, and manifest check

`scripts/build.mjs <tizen|webos|all> <dev|stg|prod|all>`:

1. Runs Vite's `build()` with `--mode` set to that Build Env and the logger from the Vite section.
2. Copies that platform's manifest and icons into `dist/<platform>/<env>`, rewrites `version`, and sets the app title for that env.
3. For webOS, copies `webOSTV.js`.
4. Runs the engine scan and the manifest check against that directory.
5. For platform `all` or env `all`, repeats each combination. The first failure exits non-zero and skips the remaining combinations.

`scanJavaScript(source)` returns `{ ok: false, reason }` when the Acorn walk from decision 7 fails. `scanCss(source)` does the same when the stylesheet text contains `:focus-visible`, a `gap`, `row-gap`, or `column-gap` declaration, `aspect-ratio`, `:is(`, `:where(`, `clamp(`, an `inset` declaration, or a `dvh`, `svh`, or `lvh` unit. The engine scan applies both functions to every `*.js` and `*.css` file under that env directory, plus the runtime-API denylist.

`check-manifests.mjs` fails on the first violated identity rule: package id, application id, `required_version`, privilege, content src, icon sizes, webOS id, `main`, `disableBackHistoryAPI`, versions equal to `package.json`, the Build Env title, `webOSTV.js` sha256, relative asset URLs, classic `webOSTV.js` script on webOS only, and the cross-bundle grep. Each `dist/webos/<env>` tree must not contain `tizen.`. Each `dist/tizen/<env>` tree must not contain `webOS`. Built HTML must not contain a `/assets/` URL. Emitted asset URLs must be relative (`./`). The built JavaScript must contain the Build Env string for that directory.

### Package and install

`.env.example` lists `TV_PLATFORM`, `TV_ENV`, `TIZEN_DEVICE`, `WEBOS_DEVICE`, and `TIZEN_SECURITY_PROFILE` with empty device and profile values. `TV_ENV` is documented as `dev`, `stg`, or `prod`, and package and install default it to `prod`. Scripts read those variables and never substitute a device or profile literal.

Command existence is `spawn` of the binary. `ENOENT` means missing.

- Missing `tizen` from `package:tizen` or `install:tizen` prints the Tizen Studio install steps and the URL `https://developer.samsung.com/smarttv/develop/getting-started/setting-up-sdk/installing-tv-sdk.html`, then exits 1.
- Missing `ares-package` or `ares-install` prints the webOS CLI install steps and the URL `https://webostv.developer.lge.com/develop/tools/cli-installation`, then exits 1.
- When `tizen` is present, `package:tizen` and `install:tizen` require `TIZEN_SECURITY_PROFILE` to be set and to appear in `tizen security-profiles list`. Otherwise they print the certificate steps and the URL `https://developer.samsung.com/smarttv/develop/getting-started/setting-up-sdk/creating-certificates.html`, then exit 1.
- `install:tizen` exits 1 when `TIZEN_DEVICE` is unset. `install:webos` exits 1 when `WEBOS_DEVICE` is unset. The message names the variable.

Successful commands:

- `tizen package -t wgt -s "$TIZEN_SECURITY_PROFILE" -- dist/tizen/$TV_ENV`
- `ares-package dist/webos/$TV_ENV`
- `tizen install -n <built.wgt> -t "$TIZEN_DEVICE"`
- `ares-install --device "$WEBOS_DEVICE" <built.ipk>`

The wgt and ipk paths are the files those CLIs just produced, discovered in the working directory, not hard-coded names beyond the CLI's own output.

## Data Models

**Build Env.** `'dev' | 'stg' | 'prod'`. `readBuildEnv` accepts only those three strings. `appTitle` maps them to `Smart TV Starter DEV`, `Smart TV Starter STG`, and `Smart TV Starter`.

**Platform.** `{ name: 'Tizen' | 'webOS', registerKeys(): void, exit(): void }`.

**ShellState.** `{ zone: 'stage' | 'dialog', stageIndex: number, dialogIndex: number, activatedStage: 0 | 1 | null, exitRequested: boolean }`. Indexes are only `0` or `1` after `reduceShell` and `focusFromHover`.

**Key map.** `{ Left: 37, Up: 38, Right: 39, Down: 40, Enter: 13, Back: 10009 | 461 }`. Back depends on `platform.name`.

**Release version.** A string matching `isReleaseVersion`. `package.json` `version` and both copied manifests use it.

**WebOSTV source record.** `{ url: string, version: string, sha256: string }` parsed from the three labeled lines in `webOSTV.SOURCE`.

**PNG size.** `{ width: number, height: number }` from IHDR.

**Scan result.** `{ ok: true } | { ok: false, reason: string }`.

**CLI failure.** `{ exitCode: 1, message: string }` where `message` includes the official URL for install or certificate failures, or the missing variable name for device failures.

## Error Handling

| Condition | Result |
| --- | --- |
| `TV_PLATFORM` missing or not `tizen` or `webos` | Vite config throws; dev and build exit non-zero |
| Build Env or `TV_ENV` not `dev`, `stg`, or `prod` | Exit 1 naming the invalid value |
| Vite build throws | `build.mjs` exits non-zero with the Vite error |
| Oxc reports it cannot lower a syntax feature | Logger turns the warning into a thrown error; build exits non-zero |
| Engine scan finds forbidden JS or CSS, or a denylisted API the polyfill does not define | Exit 1 naming the file and reason |
| Manifest check rule fails | Exit 1 naming the rule |
| `tizen` or `ares-*` binary missing | Exit 1 and the official install steps |
| Tizen profile unset or not in `tizen security-profiles list` | Exit 1 and the certificate steps |
| Device variable unset on install | Exit 1 naming `TIZEN_DEVICE` or `WEBOS_DEVICE` |
| Adapter global missing | `registerKeys` and `exit` return; no throw |
| Unmapped key | Ignored |
| Non-finite viewport size | Scale is left unchanged |

Package and install failures are not caught and retried. CI does not invoke those scripts.

## Testing Strategy

Vitest runs the unit suite in `tests/unit`. Playwright runs `tests/e2e/shell.spec.ts` as two projects, `tizen` on port 5173 and `webos` on port 5174, viewport 1920×1080, current Chromium, both dev servers in mode `dev`. Playwright starts both dev servers. It does not launch an emulator. There are no screenshot baselines. The `stg` and `prod` bundles are checked by the build, not by extra Playwright projects.

Example and integration tests, not properties:

- `package.json` has one name, no `workspaces`, the Node engine range, a locked React 19 dependency, and scripts that forward to `scripts/*.mjs`. `package-lock.json` exists. `.gitignore` covers `dist/`, `*.wgt`, and `*.ipk`.
- ESLint zones fail on fixture files that import across the banned paths, and pass on the real entries. A syntax grep fails if `src` contains `declare global` or `interface Window`.
- `tsc --noEmit` is clean. Vite config fixtures for both `TV_PLATFORM` values expose `root`, `rolldownOptions.input`, `outDir`, `base`, both chrome68 targets, disabled source maps, and disabled modulepreload polyfill. `@vitejs/plugin-legacy` is not a dependency.
- Adapter tests call register and exit with a fake global and with the global absent.
- Shell render tests, with a DOM environment, show `Tizen` or `webOS`, the Build Env text, initial `data-focused` on Primary, `data-activated` after Enter, Stay and Exit labels, and the 20px content margin. webOS hover sets `data-focused`. The Tizen render does not attach hover behavior.
- Key-code examples cover 37, 38, 39, 40, 13, 10009, and 461.
- `globalThis` and `queueMicrotask` examples run the polyfill script in a `vm` context where those bindings were removed.
- Manifest fixtures cover `stvstarter`, `stvstarter.Starter`, `required_version` 5.5, the input-device privilege, `index.html`, icon IHDR sizes, `com.smarttv.starter`, `disableBackHistoryAPI: true`, no webOS minimum-OS field, classic script versus module script, and the Tizen HTML absence of `webOSTV.js`.
- Cross-bundle grep fixtures: a `tizen.` string fails the webOS check, a `webOS` string fails the Tizen check.
- CLI tests spawn the scripts with `PATH` pointing at a temp directory. Missing binaries, missing profile, unknown profile, and missing device names assert exit code 1 and the expected URL or variable name. A fake `tizen` and `ares-package` on `PATH` assert the argument vector. Profile listing is the fake binary's stdout.
- `build` does not invoke package or install. A dry build of both platforms and all three envs is the integration test that each `dist/<platform>/<env>/index.html` references `./` assets, the polyfill is first, the bundle contains that env's name, and both checks pass. This test is the production-render gate. It does not claim to execute the bundle on Chromium 68.
- Playwright stubs `window.tizen` or `window.webOS` in an init script. `pressRemote` dispatches a `keydown` whose `keyCode` and `which` are defined by getters, because the `KeyboardEvent` constructor does not set `keyCode`. Assertions cover the platform name, the `dev` Build Env label, `data-focused` movement, the confirmation, `registerKey('Back')` on Tizen, `exit` on confirm, and hover on webOS only. Back is not sent with `keyboard.press`.

`test` and `test:e2e` do not call `package.mjs` or `install.mjs`.

UI rendering, CSS tokens, ESLint zones, Vite configuration, manifest constants, and CLI side effects are example or integration tests. They are not properties. The correctness properties below cover the pure functions where a generated input can falsify the behavior.

## Requirements Coverage

| Requirements | Design |
| --- | --- |
| 1.1–1.8 | Single `package.json`, committed lockfile, no workspaces or Turborepo, `engines.node`, `isReleaseVersion`, logic in `scripts/*.mjs` |
| 2.1–2.11 | `src/shared` and `src/apps/*` layout, adapter injected from `main.tsx`, ESLint zones |
| 3.1–3.20 | `tsconfig`, React 19, one `vite.config.ts`, `TV_PLATFORM`, Build Env mode, `dist/<platform>/<env>`, committed env files, chrome68 targets, source maps off, no legacy plugin, gitignore |
| 4.1–4.14 | Classic polyfill before the module, six APIs with Chrome comments, denylist for new missing APIs, no Luna or extra `webapis`, Tizen `required_version` 5.5, no webOS minimum OS |
| 5.1–5.14 | `Platform`, local globals, register and exit calls, no-ops, display names `Tizen` and `webOS` |
| 6.1–6.12 | 1920×1080 stage, `stageScale`, two controls, Build Env label, initial focus, `data-activated`, no rail, player, or router |
| 7.1–7.24 | `tokens.css` only, cited fallbacks, 20px margin, no Tailwind or UI kit, system font, banned CSS absent |
| 8.1–8.15 | `reduceShell`, `data-focused`, clamped row, hover on webOS, `window` listener, key codes |
| 9.1–9.9 | Dialog transitions in `reduceShell`, Stay and Exit labels, Tizen privilege, `disableBackHistoryAPI` |
| 10.1–10.21 | Manifest fields, env-specific app title, PNG IHDR, `webOSTV.SOURCE`, copy step, `withManifestVersion` |
| 11.1–11.20 | `scanJavaScript`, `scanCss`, Oxc warning logger, manifest check, relative URLs, cross-bundle grep |
| 12.1–12.44 | npm scripts for three envs per platform, `TV_ENV` default `prod`, CLI detection, profile and device failures, package and install kept out of build and tests |
| 13.1–13.25 | Vitest and Playwright on the `dev` servers, including the visible `dev` label and remote key dispatch |


## Correctness Properties

fast-check on Vitest runs these properties. Each one below is a single `fc.assert` with at least 100 runs. UI rendering, token values, ESLint zones, Vite settings, manifest constants, CLI exits, and Playwright flows stay example or integration tests, as classified in prework.

### Property 1: Focus movement

For any shell state in the stage zone whose `stageIndex` is 0 or 1, and for any finite sequence of Left, Right, Up, and Down, `reduceShell` keeps `stageIndex` in {0, 1}, leaves `zone` and `dialogIndex` unchanged, and keeps a single selected index. Up and Down do not change the index. Left decreases it by one unless it is 0, where it stays 0. Right increases it by one unless it is 1, where it stays 1. Right then Left restores the index when it was not already 1, and Left then Right restores it when it was not already 0.

**Validates: Requirements 8.1, 8.5, 8.6, 8.7, 8.8, 8.9, 13.2, 13.3**

### Property 2: Back and exit state machine

For any finite sequence of Back, Enter, Left, Right, Up, and Down applied to `initialShellState`, the zone is only `stage` or `dialog` and both indexes stay in {0, 1}. Back from the stage opens the dialog. While the dialog is open, Left and Right change only `dialogIndex` and clamp it to Stay (0) or Exit (1). Enter on Stay returns to the stage and does not set `exitRequested`. Enter on Exit sets `exitRequested`. Back from the open dialog returns to the stage and does not set `exitRequested`. `exitRequested` becomes true only from Enter on Exit.

**Validates: Requirements 9.1, 9.3, 9.4, 9.5, 9.6, 9.7, 13.4, 13.5**

### Property 3: Stage scale

For any finite viewport width greater than 0 and height greater than 0, `stageScale(width, height)` equals `min(width / 1920, height / 1080)`. In particular, `stageScale(1920, 1080)` equals 1.

**Validates: Requirements 6.2, 6.3**

### Property 4: Release version grammar

For any string, `isReleaseVersion(value)` is true if and only if `value` matches `^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$`.

**Validates: Requirements 13.8**

### Property 5: Object.fromEntries round trip

For any plain object whose own keys are strings and whose values are JSON values, after the polyfill is installed in a realm that did not provide `Object.fromEntries`, `Object.fromEntries(Object.entries(object))` deep-equals `object`.

**Validates: Requirements 4.3**

### Property 6: String replaceAll reference

For any string receiver, any non-empty string search, and any string replacement that contains no `$`, the polyfilled `replaceAll(search, replacement)` equals `receiver.split(search).join(replacement)`.

**Validates: Requirements 4.6**

### Property 7: Array.flat reference

For any array whose elements are JSON values or arrays of JSON values, the polyfilled `flat()` equals a one-level reference flatten that concatenates nested arrays and leaves non-arrays in place.

**Validates: Requirements 4.7**

### Property 8: Promise.allSettled reference

For any array of promises that each fulfill or reject with a JSON value, the polyfilled `Promise.allSettled` resolves to the same ordered list of `{ status: 'fulfilled', value }` or `{ status: 'rejected', reason }` results as settling each promise on its own.

**Validates: Requirements 4.8**

### Property 9: Engine syntax gate

For any program generated from identifiers, decimal numbers, strings, bigint literals, arithmetic, calls, and `const` bindings, `scanJavaScript` accepts the program. The same program with optional chaining, nullish coalescing, or a logical assignment (`&&=`, `||=`, or `??=`) inserted is rejected. A program whose only syntax beyond ES2019 is a bigint literal is accepted.

**Validates: Requirements 11.1, 11.2, 11.3, 11.4, 11.5**

### Property 10: Banned CSS gate

For any stylesheet composed only of `margin`, `width`, `height`, `color`, `background`, `font-size`, `font-family`, `outline`, `display`, and `transform`, using `px` lengths and hex colors, `scanCss` accepts the stylesheet. Inserting `:focus-visible`, a `gap`, `row-gap`, or `column-gap` declaration, `aspect-ratio`, `:is(`, `:where(`, `clamp(`, an `inset` declaration, or a `dvh`, `svh`, or `lvh` unit makes `scanCss` reject it.

**Validates: Requirements 11.7, 11.8, 11.9, 11.10, 11.11, 11.12, 11.13**

### Property 11: Relative asset URLs

For any asset file name of letters and digits, HTML that references `./assets/<name>` passes the relative-URL check, and HTML that references `/assets/<name>` fails it.

**Validates: Requirements 11.15, 11.16**

### Property 12: Manifest version round trip

For any string that `isReleaseVersion` accepts, writing that string into the Tizen `config.xml` copy and into the webOS `appinfo.json` copy produces documents whose read-back version equals the input string.

**Validates: Requirements 10.15, 10.16**

### Property 13: webOSTV.js sha256

For any byte sequence, `sha256Matches(bytes, sha256(bytes))` is true, and `sha256Matches(bytes, digest)` is false when `digest` differs in any hexadecimal digit from `sha256(bytes)`.

**Validates: Requirements 10.13**

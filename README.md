# HerciniaFIX for DeepSeek harness

English | [中文](README.zh.md)

**HerciniaFIX for DeepSeek harness** is an independent, frozen customization built on top of [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) (`0.2.3-alpha.4` / commit `da0d9842`). It is not affiliated with, sponsored by, or endorsed by DeepSeek AI (see [BRAND_GUIDELINES.md](BRAND_GUIDELINES.md)).

Like upstream DeepSeek Harness (`dsh`), it retains the **everything-is-a-plugin** architecture powered by [Cordis](https://github.com/cordiverse/cordis) ([_A Programming Paradigm for Spatiotemporal Composability_](https://arxiv.org/abs/2608.25512)), redesigns the interface in **macOS 27 (Golden Gate / Refined Liquid Glass)** style, disables official auto-updates and default telemetry/remote-config polling, and optimizes core V8 hot paths while keeping 100% compatibility with official [`dsh-plugin`](https://github.com/topics/dsh-plugin) packages.

Upstream documentation: [https://deepseek-harness.github.io/deepseek-harness/](https://deepseek-harness.github.io/deepseek-harness/)

## Developer preview

DeepSeek Harness is in _developer preview_, and this fork freezes upstream at `da0d9842` for local control while preserving plugin compatibility.

Review the [safety notice](SAFETY.md) before running the project.

## Comparison with Upstream

| Dimension | Upstream (`deepseek-ai/deepseek-harness` @ `da0d9842`) | HerciniaFIX for DeepSeek harness |
| :--- | :--- | :--- |
| **Upstream Sync & Updates** | Desktop auto-updater and mandatory update policy enabled by default | Disabled by default in `apps/desktop/src/main.ts` (`DSH_ENABLE_OFFICIAL_UPDATES=1` to opt in); `origin` upstream remote detached on frozen branch |
| **Remote Config Polling** | `remote-config` plugin active in Desktop Host (`disabled: false`) | Disabled by default (`disabled: true` in `apps/desktop-host/cordis.patch.yml`), with unit tests covering default disabled & explicit opt-in loading |
| **Product Telemetry** | Enabled unless `DSH_TELEMETRY_DISABLED=1` is passed externally | Disabled by default (`process.env.DSH_TELEMETRY_DISABLED ?? '1'` in `apps/cli/src/profile-boot.ts`); pass `DSH_TELEMETRY_DISABLED=0` to opt in |
| **Visual Style & Theme** | Upstream default DeepSeek Web / Desktop palette and motion | **macOS 27 Golden Gate (Refined Liquid Glass)** across **Windows Desktop, macOS, and Web**: floating rounded workspace canvas over an atmospheric titlebar wash, transparent docked sidebar, frosted composer/headers/menus/modals/toasts, Apple Blue (`#007AFF` / `#0A84FF`) primary buttons with top glass sheen, tactile spring micro-interactions, and `prefers-reduced-transparency` / `prefers-reduced-motion` fallbacks |
| **Startup & Runtime Hot Paths** | Baseline CLI/Web boot (`10,489.7 ms` cold), `createRequire.resolve.paths` graph scans, serial Desktop startup waits, eager allocations in `PartialArguments` & tool/conversation folding | V8 CPU-profiled optimizations: **-65.1% (2.86× faster)** cold `dsh web` startup (`10,489.7 ms -> 3,663.9 ms`), **-14.9%** warm `dsh web` startup (`3,750.4 ms -> 3,190.2 ms` avg), `createRuntimeResolution()` down to `118.55 ms` / `83.43 ms` (694 entries), **1.44×–2.93×** faster CLI `--version`/`--help`, and **20.0%–40.6%** faster `conversation-fold` scenarios |
| **Windows Installer & File Extraction** | License files extracted into root install dir, 50+ Chromium `.pak` locales kept, raw folder browse, OS/linker artifacts & foreign prebuilds copied | Consolidates 7-Zip & Electron/Chromium licenses into `licenses/`, prunes unused Chromium `.pak` locales to supported languages, excludes `.DS_Store`/`Thumbs.db`/`*.ilk`/`*.tlog` and non-target `@esbuild/*`/`@img/sharp-*`/`@koromix/koffi-*` prebuilds, auto-appends `\HerciniaFIX` when browsing a parent folder, and sweeps stale `.new-*`/`.old-*` staging dirs |
| **Official Plugin Compatibility** | Native Cordis kernel, slots, `--dsw-*` tokens, `ctx.theme` | **100% preserved**: zero breaking changes to Cordis kernel, service contracts, slot names, `ctx.theme` API, `--dsw-*` CSS contracts, or illustration palettes |

## Enhancements and Changes

### 1. Official Update, Remote Config & Telemetry Isolation

- **Desktop Updater Gate (`apps/desktop/src/main.ts`)**: `DesktopUpdateCoordinator` `enabled` callback and `dshMandatoryUpdatePolicy` configuration are gated behind `process.env.DSH_ENABLE_OFFICIAL_UPDATES === '1'`.
- **Desktop Host Remote Config (`apps/desktop-host/cordis.patch.yml`)**: Sets `remote-config` to `disabled: true`, verified in `packages/boot/remote-config/tests/loader.spec.ts` for both default disabled state and explicit `disabled: false` loading.
- **CLI & Runtime Telemetry Default (`apps/cli/src/profile-boot.ts`)**: Sets `telemetryDisabledEnv: process.env.DSH_TELEMETRY_DISABLED ?? '1'` so CLI and Web launches opt out of product telemetry unless explicitly enabled, while `apps/desktop/src/main.ts` skips the synchronous `analyticsEnabled()` HTTP round-trip when telemetry is disabled.

### 2. macOS 27 (Golden Gate / Liquid Glass) Visual & Spring-Motion Customization

- **Typography, Spring Curves & Radii (`packages/client/ui-theme/src/styles/base.css`)**: Adopts Apple system stacks (`SF Pro Text`, `SF Pro Display`, `SF Mono`), spring/fluid timing curves (`--dsw-ease-spring: cubic-bezier(0.22, 1.24, 0.36, 1)`, `--dsw-ease-fluid: cubic-bezier(0.22, 1, 0.36, 1)`), and `6px`/`10px`/`14px`/`18px`/`22px`/`26px` radii with crisp font smoothing.
- **Cross-Platform Liquid Glass Tokens (`packages/client/ui-theme/src/styles/design-platform.css`, `gradient-shadow-text.css`)**: Applies `#007AFF` / `#0A84FF` Apple Blue primary buttons with `--dsw-glass-button-sheen`, translucent blue-tinted bubbles, `#eef2f9` / `#18181b` sidebar fills, `#1c1c1e` dark base surfaces, `--dsw-glass-surface` / `--dsw-glass-surface-elevated` / `--dsw-glass-backdrop` (`blur(28px) saturate(190%)`), `--dsw-mask-blur` (`blur(12px) saturate(145%)`), and specular top-rim lighting across Light and Dark themes.
- **Zero-Flicker Boot Background & Window Chrome (`packages/client/ui-theme/src/boot-theme.ts`, `apps/desktop/src/main.ts`)**: Sets `DARK_BACKGROUND` to `#1c1c1e` and aligns Windows `chromeFallbackFill()` to `#18181b` (dark) and `#eef2f9` (light).
- **Floating Windows Canvas & Transparent Sidebar (`packages/client/ui-layout/src/client/AppFrame.module.css`, `packages/client/ui-sidebar/src/client/SidebarRoot.module.css`)**: Extends an atmospheric multi-stop gradient wash across `[data-windows-titlebar] .frame`, makes the docked Windows sidebar transparent so the wash flows seamlessly from titlebar into navigation, floats the rounded `.centerCol` canvas with `--dsw-elevation-panel`, and clears glass washes cleanly under `@media (prefers-reduced-transparency: reduce)`.
- **Frosted Interactive Surfaces & Tactile Springs (`InputBar.module.css`, `ConversationRoot.module.css`, `Button.module.css`, `Modal.module.css`, `MenuSurface.module.css`, `SegmentedControl.module.css`, `Switch.module.css`, `Toast.module.css`, `UserMessageBubble.module.css`)**: Upgrades composer cards, conversation headers, modals, menus, segmented controls, switches, toasts, and buttons with Liquid Glass translucency, spring entry keyframes (`modalDialogEnter`, `dsh-toast-in`), subtle tactile `:active` press scaling, and complete `@media (prefers-reduced-motion: reduce)` / `@media (prefers-reduced-transparency: reduce)` guards.

### 3. V8-Profiled Startup, Module Resolution & Hot-Path Optimizations

- **Package & Module Resolution Engine (`packages/boot/app-boot/src/profile.ts`, `packages/boot/app-boot/src/profile-resolution/resolver.ts`)**: Replaces per-edge `createRequire(anchor).resolve.paths` allocations with pure-path `nodeModuleSearchPaths` + `isBuiltin` checks, shares a per-invocation `ResolutionScanCache` (`searchPathsCache`, `existsCache`, `realDirCache`, `manifestCache`) across `createRuntimeResolution()`, replaces BFS `queue.shift()` with O(1) cursor loops, memoizes `selfReferenceByDir` in `ResolutionRouter` (cleared on `replace()`), and uses injected `nodeModulePaths` with `parentModuleDir` in `routeScoped` / `nativePackageDir`.
- **Electron & Host Boot Acceleration (`apps/desktop/src/main.ts`, `apps/desktop-host/src/index.ts`, `apps/desktop-host/src/cli.ts`)**: Enables Node V8 bytecode caching (`enableCompileCache` in `userData/v8-compile-cache` plus `NODE_COMPILE_CACHE` passed to `DesktopHostProcess`), parallelizes `readDesktopSettings()` and `readFile(package.json)` reads at startup, overlaps `navigateMain(applicationUrl)` concurrently with `backend.start()` inside `reconcileBackend()`, and runs the `analyticsEnabled()` check asynchronously.
- **CLI Fast Startup (`apps/cli/src/bin.ts`)**: Enables Node 24 `enableCompileCache()`, reads local `package.json` version directly via `readCliVersion()`, and dynamically imports `@deepseek-ai/dsh-app-boot` only inside `case 'profile'`.
- **Lazy Streaming JSON Buffers (`packages/util/values/src/partial-json.ts`)**: Lazily allocates `#ends`, `#nestedEnds`, `#entries`, `#order`, and `#reads` in `PartialArguments` and shares frozen `EMPTY_KEYS`.
- **Zero-Copy Tool Call Tree Validation & Projection (`packages/client/ui-chat/src/client/conversation-nodes/tool.ts`, `packages/client/ui-trajectory/src/client/trajectory-tool-definition.ts`)**: Adds O(1) zero-allocation fast paths in `acceptsEdge`, replaces per-recursion `new Set(visited)` cloning with single-`Set` backtracking, shares frozen `EMPTY_SUBCALLS` for leaf calls in Chat, and avoids intermediate arrays/closures in `projectCall`.
- **Conversation Timeline & Assembler Fast Paths (`packages/client/ui-conversation/src/client/conversation/location-index.ts`, `assembler.ts`)**: Adds `WeakMap` location caches (`turnLocationCache`, `stepLocationCache`) guarded by turn-object identity, adds `lastIndexedTurn`/`lastIndexedSeqs` caching in `indexTurnSeq`, inlines coordinate parsing and `lastTurnDraft`/`lastStepDraft` in `rebuild`/`appendNonBoundary`, skips array cloning/sorting in `replaceWindow` when already ordered by `seq`, eliminates the per-event `matchFor` closure in `dispatchInput`, and bypasses `conversationContextKey`/`contexts.get`/`.at(-1)` on the `acceptMatch` fast path.

All numbers below are real measured values from the isolated frozen environment (`Node v24.23.0`, `vitest.bench.config.ts`, and `dsh web` startup instrumentation):

| Benchmark / Metric | Upstream Baseline | HerciniaFIX | Speedup / Change |
| :--- | :--- | :--- | :--- |
| `dsh web` cold startup (to listening URL) | `10,489.7 ms` | `3,663.9 ms` | **-65.1%** (**2.86× faster**) |
| `dsh web` warm startup (avg of 3 runs) | `3,750.4 ms` | `3,190.2 ms` | **-14.9%** (`3,239.0 / 3,201.4 / 3,130.1 ms`) |
| `createRuntimeResolution()` (694 package entries) | `1,200.6 ms` (baseline cold profile) | `118.55 ms` first / `83.43 ms` warm avg | **-90.1%** first / **-93.1%** warm |
| `dsh --version` (cold / `NODE_COMPILE_CACHE`) | `249.6 ms` / `204.7 ms` | `85.1 ms` / `82.9 ms` | **-65.9%** (**2.93×**) / **-59.5%** |
| `dsh --help` (cold / `NODE_COMPILE_CACHE`) | `154.4 ms` / `131.2 ms` | `84.6 ms` / `90.8 ms` | **-45.2%** (**1.83×**) / **-30.8%** |
| `conversation-fold/large-window` (`smallFoldMs` / `largeFoldMs`) | `41.6 ms` / `23.2 ms` | `26.9 ms` / `16.0 ms` | **-35.3%** / **-31.0%** |
| `conversation-fold/ptc-dispatch-fan-out` (`foldMs`) | `382.4 ms` | `306.0 ms` | **-20.0%** |
| `conversation-fold/ptc-dispatch-fan-out` (`trajectoryFoldMs`) | `342.5 ms` | `206.5 ms` | **-39.7%** (now within `250 ms` budget) |
| `conversation-fold/preparing-write` (512 KiB) | `498.5 ms` (`22.19 MB`) | `361.21 ms` (`20.71 MB`) | **-27.5%** (`-6.7%` retained heap) |
| `conversation-fold/preparing-bash` (128 KiB) | `112.7 ms` (`5.87 MB`) | `80.59 ms` (`5.48 MB`) | **-28.5%** (`-6.6%` retained heap) |
| `conversation-fold/streaming-text-ordinary-4096` | `59.9 ms` | `39.75 ms` | **-33.6%** |
| `conversation-fold/streaming-reasoning-leading-whitespace-4096` | `73.5 ms` | `43.65 ms` | **-40.6%** |
| `conversation-fold/streaming-text-ordinary-16384` | `170.0 ms` | `128.79 ms` | **-24.2%** |
| `conversation-fold/streaming-reasoning-leading-whitespace-16384` | `193.5 ms` | `132.06 ms` | **-31.8%** |
| `user-text` / `session-open` (isolated) | 64/64 pass / baseline | 64/64 pass / no regression | **Zero regressions** |

### 4. Windows Desktop Installer & File Extraction Hygiene

- **License Subdirectory & Locale Pruning (`apps/desktop/scripts/installer-directories.nsh`, `apps/desktop/scripts/electron-builder-config.mjs`)**: Places 7-Zip installer licenses (`7zip-installer-LICENSE.txt`, `7zip-installer-COPYING.txt`) and Electron/Chromium licenses (`LICENSE.electron.txt`, `LICENSES.chromium.html`) under `$INSTDIR\licenses\` instead of the install root, and prunes unused Chromium `.pak` files down to supported app locales (`de`, `en-GB`, `en-US`, `es`, `es-419`, `fr`, `ja`, `pt-BR`, `pt-PT`, `ru`, `zh-CN`, `zh-TW`).
- **Stale Staging Sweep & Clean Folder Picking (`apps/desktop/scripts/installer-directories.nsh`, `apps/desktop/installer/pages.nsh`)**: Sweeps leftover `$dshFinalDirectory.new-*` and `.old-*` sibling staging directories in `dshFinishDirectories`, and updates `InstallerBrowsePath` to automatically append `\HerciniaFIX` when choosing a generic parent folder without `${APP_EXECUTABLE_FILENAME}`.
- **Runtime File Exclusion Policy (`apps/desktop/scripts/runtime-file-policy.ts`, `apps/desktop/tests/runtime-file-policy.spec.ts`)**: Excludes `.DS_Store`, `Thumbs.db`, `*.ilk`, `*.tlog`, and non-target `@esbuild/*`, `@img/sharp-*`, and `@koromix/koffi-*` native prebuild packages from packaged Desktop runtimes.

### 5. Plugin & Token Compatibility Guarantees

- Preserves every `--dsw-*` semantic CSS variable, slot contract, Cordis service interface, and `ctx.theme` API expected by third-party and official plugins.
- Leaves illustration neutral tokens (`--dsw-static-neutral-bluish-55/90/310/600/700/750/850` and `--dsw-alias-illustration-*`) untouched so bundled illustrations and plugin assets render with full color fidelity.

## Run

### Run from source

To build and launch **HerciniaFIX for DeepSeek harness** from source:

```sh
git clone https://github.com/<your-account>/HerciniaFIX-for-DeepSeek-harness.git
cd HerciniaFIX-for-DeepSeek-harness
pnpm install --frozen-lockfile
pnpm run build:native-system
pnpm run build:lib
pnpm run build:web
node apps/cli/lib/bin.js web --no-open
```

The command starts the Web UI at `http://127.0.0.1:3080` by default (prints an authenticated localhost URL when `--no-open` is passed). See the upstream [Web UI guide](docs/user/guide/index.md) for usage details.

### Runtime Environment Switches

| Variable | Default in HerciniaFIX | Opt-in / Upstream Behavior |
| :--- | :--- | :--- |
| `DSH_ENABLE_OFFICIAL_UPDATES` | Unset (desktop updates disabled) | Set `1` to re-enable official Desktop auto-updates |
| `DSH_TELEMETRY_DISABLED` | `'1'` (telemetry disabled) | Set `0` to re-enable product telemetry |

## Community and support

- Follow upstream [DeepSeek Harness GitHub Discussions](https://github.com/deepseek-ai/deepseek-harness/discussions) and plugin packaging conventions under the [`dsh-plugin`](https://github.com/topics/dsh-plugin) topic.
- Follow upstream brand naming rules in [BRAND_GUIDELINES.md](BRAND_GUIDELINES.md) when distributing derivatives.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## Development

Start with the [development guide](docs/development.md) and [architecture documentation](docs/architecture.md).

`pnpm run dev:web` builds, serves, and rebuilds client bundles on source edits in one terminal, and `make help` lists the matching Make targets for Web and Desktop; the guide's application commands section owns the full table.

For agents, follow [AGENTS.md](AGENTS.md).

## Citation

This project builds on upstream DeepSeek Harness:

```bibtex
@misc{deepseek-harness2026,
  title={DeepSeek Harness: Everything is a Plugin},
  author={DeepSeek-AI},
  year={2026},
  publisher={GitHub},
  howpublished={\url{https://github.com/deepseek-ai/deepseek-harness}},
}
```

## License

[MIT](LICENSE)

Third-party dependencies and their licenses are disclosed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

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
| **Visual Style & Theme** | Upstream default DeepSeek Web / Desktop palette and motion | **macOS 27 Golden Gate (Refined Liquid Glass)**: SF Pro / SF Mono stacks, `cubic-bezier(0.22, 1, 0.36, 1)`, 6–26px radius scale, `#007AFF` / `#0A84FF` accents, `#1c1c1e` dark base & boot background, `blur(28px) saturate(190%) brightness(1.03)` glass menus, and sidebar wash with `prefers-reduced-transparency` fallback |
| **Runtime Hot Paths** | Baseline CLI eager boot, eager allocations in `PartialArguments`, O(N)/per-node cloning in tool trees & conversation folding | V8 CPU-profiled optimizations: **1.44×–2.93×** faster CLI `--version`/`--help` and **20.0%–40.6%** faster `conversation-fold` scenarios |
| **Official Plugin Compatibility** | Native Cordis kernel, slots, `--dsw-*` tokens, `ctx.theme` | **100% preserved**: zero breaking changes to Cordis kernel, service contracts, slot names, `ctx.theme` API, `--dsw-*` CSS contracts, or illustration palettes |

## Enhancements and Changes

### 1. Official Update, Remote Config & Telemetry Isolation

- **Desktop Updater Gate (`apps/desktop/src/main.ts`)**: `DesktopUpdateCoordinator` `enabled` callback and `dshMandatoryUpdatePolicy` configuration are gated behind `process.env.DSH_ENABLE_OFFICIAL_UPDATES === '1'`.
- **Desktop Host Remote Config (`apps/desktop-host/cordis.patch.yml`)**: Sets `remote-config` to `disabled: true`, verified in `packages/boot/remote-config/tests/loader.spec.ts` for both default disabled state and explicit `disabled: false` loading.
- **CLI & Runtime Telemetry Default (`apps/cli/src/profile-boot.ts`)**: Sets `telemetryDisabledEnv: process.env.DSH_TELEMETRY_DISABLED ?? '1'` so CLI and Web launches opt out of product telemetry unless explicitly enabled.

### 2. macOS 27 (Golden Gate / Liquid Glass) Visual Customization

- **Typography, Motion & Radius (`packages/client/ui-theme/src/styles/base.css`)**: Adopts Apple system stacks (`SF Pro Text`, `SF Pro Display`, `SF Mono`), spring-like `cubic-bezier(0.22, 1, 0.36, 1)` transitions, and `6px`/`10px`/`14px`/`18px`/`22px`/`26px` radii.
- **Palette & Glass Surfaces (`packages/client/ui-theme/src/styles/design-platform.css`, `gradient-shadow-text.css`)**: Applies `#007AFF` / `#0A84FF` system blues, `#1c1c1e` dark neutral base surfaces, `blur(28px) saturate(190%) brightness(1.03)` floating backdrop filters, and Web / darwin sidebar glass & wash tokens.
- **Zero-Flicker Boot Background (`packages/client/ui-theme/src/boot-theme.ts`)**: Sets `DARK_BACKGROUND` to `#1c1c1e` so pre-plugin first paint matches dark Liquid Glass surfaces.
- **Sidebar Ambient Wash (`packages/client/ui-layout/src/client/AppFrame.module.css`)**: Adds a subtle `--dsw-specific-sidebar-wash-*` gradient wash on `.sidebarCol` alongside `background: var(--dsw-specific-sidebar-fill);` and clears it automatically under `@media (prefers-reduced-transparency: reduce)`.

### 3. V8-Profiled Hot-Path Optimizations & Benchmarks

- **CLI Fast Startup (`apps/cli/src/bin.ts`)**: Enables Node 24 `enableCompileCache()`, reads local `package.json` version directly via `readCliVersion()`, and dynamically imports `@deepseek-ai/dsh-app-boot` only inside `case 'profile'`.
- **Lazy Streaming JSON Buffers (`packages/util/values/src/partial-json.ts`)**: Lazily allocates `#ends`, `#nestedEnds`, `#entries`, `#order`, and `#reads` in `PartialArguments` and shares frozen `EMPTY_KEYS`.
- **Zero-Copy Tool Call Tree Validation & Projection (`packages/client/ui-chat/src/client/conversation-nodes/tool.ts`, `packages/client/ui-trajectory/src/client/trajectory-tool-definition.ts`)**: Adds O(1) zero-allocation fast paths in `acceptsEdge`, replaces per-recursion `new Set(visited)` cloning with single-`Set` backtracking, shares frozen `EMPTY_SUBCALLS` for leaf calls in Chat, and avoids intermediate arrays/closures in `projectCall`.
- **Conversation Timeline & Assembler Fast Paths (`packages/client/ui-conversation/src/client/conversation/location-index.ts`, `assembler.ts`)**: Adds `WeakMap` location caches (`turnLocationCache`, `stepLocationCache`) guarded by turn-object identity, adds `lastIndexedTurn`/`lastIndexedSeqs` caching in `indexTurnSeq`, inlines coordinate parsing and `lastTurnDraft`/`lastStepDraft` in `rebuild`/`appendNonBoundary`, skips array cloning/sorting in `replaceWindow` when already ordered by `seq`, eliminates the per-event `matchFor` closure in `dispatchInput`, and bypasses `conversationContextKey`/`contexts.get`/`.at(-1)` on the `acceptMatch` fast path.

All numbers below are real measured medians from the isolated frozen environment (`Node v24.23.0`, `vitest.bench.config.ts`):

| Benchmark / Metric | Upstream Baseline | HerciniaFIX | Speedup / Change |
| :--- | :--- | :--- | :--- |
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

### 4. Plugin & Token Compatibility Guarantees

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

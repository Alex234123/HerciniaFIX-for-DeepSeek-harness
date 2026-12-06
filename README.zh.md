# HerciniaFIX for DeepSeek harness

[English](README.md) | 中文

**HerciniaFIX for DeepSeek harness** 是基于开源项目 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)（`0.2.3-alpha.4` / 提交 `da0d9842`）冻结并独立定制的增强分支；本项目与 DeepSeek AI 无官方关联、赞助或背书关系（参见 [BRAND_GUIDELINES.zh.md](BRAND_GUIDELINES.zh.md)）。

本项目完整延续上游 `dsh` 基于 [Cordis](https://github.com/cordiverse/cordis) 的**一切皆插件**架构（参见论文 [_A Programming Paradigm for Spatiotemporal Composability_](https://arxiv.org/abs/2608.25512)），在保持官方 [`dsh-plugin`](https://github.com/topics/dsh-plugin) 插件 100% 兼容的基础上，全面定制 **macOS 27（Golden Gate / Refined Liquid Glass）** 视觉风格，默认屏蔽官方自动更新与遥测/远程配置轮询，并基于 V8 CPU 采样对关键热路径进行深度性能优化。

上游文档：[https://deepseek-harness.github.io/deepseek-harness/](https://deepseek-harness.github.io/deepseek-harness/)

## 开发者预览

DeepSeek Harness 仍处于 _开发者预览_ 阶段，本项目将其上游底座冻结于 `da0d9842` 以保障本地可控性与官方插件兼容性。

运行本项目前，请阅读[安全说明](SAFETY.zh.md)。

## 与原版对比

| 对比维度 | 原版 (`deepseek-ai/deepseek-harness` @ `da0d9842`) | HerciniaFIX for DeepSeek harness |
| :--- | :--- | :--- |
| **官方更新策略** | Desktop 自动更新器与强制更新策略默认启用 | 默认在 `apps/desktop/src/main.ts` 中禁用（仅在设置 `DSH_ENABLE_OFFICIAL_UPDATES=1` 时启用）；冻结分支已断开上游 `origin` 远端 |
| **远程配置轮询** | Desktop Host 中 `remote-config` 默认启用（`disabled: false`） | 在 `apps/desktop-host/cordis.patch.yml` 中默认设为 `disabled: true`，并新增单测验证默认禁用与显式启用路径 |
| **遥测数据上报** | 默认开启（需手动设置环境变量关闭） | 在 `apps/cli/src/profile-boot.ts` 默认设为 `DSH_TELEMETRY_DISABLED ?? '1'`，需恢复时显式传入 `DSH_TELEMETRY_DISABLED=0` |
| **视觉与主题风格** | 原版默认 DeepSeek Web / Desktop 配色与动效 | **macOS 27 Golden Gate（液态玻璃）全端定制**（Windows Desktop / macOS / Web）：标题栏氛围光渐变画框与悬浮圆角主画布、Windows 停靠侧栏全透明贯通、磨砂玻璃输入栏/页眉/菜单/弹窗/Toast、Apple 蓝（`#007AFF` / `#0A84FF`）主按钮顶部高光、弹性微交互动画，及完整的 `prefers-reduced-transparency` / `prefers-reduced-motion` 无障碍回退 |
| **启动与热路径性能** | 原版全量启动（`10,489.7 ms` 冷启动）、逐边 `createRequire.resolve.paths` 扫描、Desktop 串行等待、折叠路径重复分配 | 基于 V8 CPU Profile 深度优化：`dsh web` 冷启动 **-65.1%（提速 2.86×）**（`10,489.7 ms -> 3,663.9 ms`）、热启动均速 **-14.9%**（`3,750.4 ms -> 3,190.2 ms`）、`createRuntimeResolution()` 降至 `118.55 ms` / `83.43 ms`（694 个包条目）、CLI `--version`/`--help` 提速 **1.44×–2.93×**、`conversation-fold` 核心折叠场景提速 **20.0%–40.6%** |
| **Windows 安装与释放规范** | 许可证散落安装根目录、保留 50+ 无用语言 `.pak`、选目录直接解包、复制残留元数据与跨平台预编译包 | 7-Zip 与 Electron/Chromium 许可证统一收纳至 `licenses/`、按支持语种裁剪 Chromium `.pak`、排除 `.DS_Store`/`Thumbs.db`/`*.ilk`/`*.tlog` 与非目标 `@esbuild/*`/`@img/sharp-*`/`@koromix/koffi-*` 预编译包、选父目录自动追加 `\HerciniaFIX` 并清扫残留 `.new-*`/`.old-*` 暂存目录 |
| **官方插件兼容性** | 原生 Cordis 内核、Slot、`--dsw-*` CSS 变量、`ctx.theme` | **100% 保留**：完全兼容所有 Cordis 生命周期、服务契约、UI Slot、`ctx.theme` API、`--dsw-*` 变量契约与插画专用色板 |

## 增强点与改动点

### 1. 屏蔽官方更新、远程配置轮询与默认遥测

- **Desktop 更新总开关（`apps/desktop/src/main.ts`）**：将 `DesktopUpdateCoordinator` 的 `enabled` 回调及 `dshMandatoryUpdatePolicy` 配置收口至 `process.env.DSH_ENABLE_OFFICIAL_UPDATES === '1'` 门控下，默认完全关闭官方更新检查与强制更新窗口。
- **Desktop Host 远程配置禁用（`apps/desktop-host/cordis.patch.yml`）**：将 `remote-config` 设为 `disabled: true`，并在 `packages/boot/remote-config/tests/loader.spec.ts` 中覆盖默认禁用与 `disabled: false` 显式启用的断言测试。
- **CLI 与运行时默认静默遥测（`apps/cli/src/profile-boot.ts`、`apps/desktop/src/main.ts`）**：`telemetryDisabledEnv` 默认取 `process.env.DSH_TELEMETRY_DISABLED ?? '1'`，默认阻止产品遥测上报；当遥测关闭时，`apps/desktop/src/main.ts` 亦跳过启动阶段的 `analyticsEnabled()` HTTP 阻塞轮询。

### 2. macOS 27 (Golden Gate / Liquid Glass) 全端视觉与弹性动效定制

- **字体、弹性曲线与圆角体系（`packages/client/ui-theme/src/styles/base.css`）**：切换至苹果系统字体栈（`SF Pro Text`、`SF Pro Display`、`SF Mono`），新增弹性与流体时间曲线（`--dsw-ease-spring: cubic-bezier(0.22, 1.24, 0.36, 1)`、`--dsw-ease-fluid: cubic-bezier(0.22, 1, 0.36, 1)`），圆角阶梯升级为 `6px` / `10px` / `14px` / `18px` / `22px` / `26px`，并启用字体抗锯齿优化。
- **跨端液态玻璃变量体系（`packages/client/ui-theme/src/styles/design-platform.css`、`gradient-shadow-text.css`）**：Light/Dark 主题统一切换为 `#007AFF` / `#0A84FF` Apple 蓝主按钮与 `--dsw-glass-button-sheen` 顶部光泽、浅/深蓝半透明对话气泡、`#eef2f9` / `#18181b` 侧栏底色、`#1c1c1e` 暗色基底，以及 `--dsw-glass-surface` / `--dsw-glass-surface-elevated` / `--dsw-glass-backdrop`（`blur(28px) saturate(190%)`）、`--dsw-mask-blur`（`blur(12px) saturate(145%)`）和顶边镜面高光投影。
- **零闪烁首屏底色与窗口配色（`packages/client/ui-theme/src/boot-theme.ts`、`apps/desktop/src/main.ts`）**：同步将 `DARK_BACKGROUND` 更新为 `#1c1c1e`，并将 Windows `chromeFallbackFill()` 对齐为暗色 `#18181b` / 亮色 `#eef2f9`。
- **Windows 悬浮圆角画布与无缝侧栏（`packages/client/ui-layout/src/client/AppFrame.module.css`、`packages/client/ui-sidebar/src/client/SidebarRoot.module.css`）**：为 Windows 标题栏外框 `[data-windows-titlebar] .frame` 叠加全幅环境渐变洗色，停靠状态 `.sidebarCol` 全透明贯通标题栏，主内容区 `.centerCol` 改为带 `--dsw-elevation-panel` 投影的悬浮圆角卡片，并在 `@media (prefers-reduced-transparency: reduce)` 下自动退回纯色填充。
- **毛玻璃浮层与触感弹簧交互（`InputBar.module.css`、`ConversationRoot.module.css`、`Button.module.css`、`Modal.module.css`、`MenuSurface.module.css`、`SegmentedControl.module.css`、`Switch.module.css`、`Toast.module.css`、`UserMessageBubble.module.css`）**：为输入卡片、对话顶栏、弹窗、菜单、分段控件、开关、Toast 通知与侧栏按钮加入液态玻璃半透明模糊、`modalDialogEnter`/`dsh-toast-in` 弹性入场动画与细腻的 `:active` 按压缩放反馈，同时全部配备 `@media (prefers-reduced-motion: reduce)` 与 `@media (prefers-reduced-transparency: reduce)` 保护。

### 3. 基于 V8 CPU Profile 的深度启动与热路径优化

- **包解析与模块路由引擎重构（`packages/boot/app-boot/src/profile.ts`、`packages/boot/app-boot/src/profile-resolution/resolver.ts`）**：在 `packageDirFromAnchor` 用纯路径 `nodeModuleSearchPaths` 与 `isBuiltin` 校验替代每条依赖边重建 `createRequire(anchor).resolve.paths`；在 `createRuntimeResolution()` 内共享 `ResolutionScanCache`（`searchPathsCache`、`existsCache`、`realDirCache`、`manifestCache`）；将 BFS `queue.shift()` 替换为 O(1) 游标扫描；在 `ResolutionRouter` 中按目录缓存 `selfReferenceByDir` 并在 `replace()` 时清空，同时在 `routeScoped` / `nativePackageDir` 中复用注入的 `nodeModulePaths` 与 `parentModuleDir`。
- **Electron 主进程与 Desktop Host 并行/字节码缓存启动（`apps/desktop/src/main.ts`、`apps/desktop-host/src/index.ts`、`apps/desktop-host/src/cli.ts`）**：在 Electron 主进程（`userData/v8-compile-cache`）、Desktop Host 与 CLI 入口全面启用 V8 编译字节码缓存（并向 `DesktopHostProcess` 注入 `NODE_COMPILE_CACHE`）；启动时并行预读 `readDesktopSettings()` 与 `package.json`，在 `reconcileBackend()` 中并行执行 `navigateMain(applicationUrl)` 与 `backend.start()`，并将 `analyticsEnabled()` 检查改为非阻塞后台探测。
- **CLI 懒加载与字节码缓存启动（`apps/cli/src/bin.ts`）**：启用 Node 24 `enableCompileCache()`、通过 `readCliVersion()` 本地直读版本号，并将 `@deepseek-ai/dsh-app-boot` 移至 `case 'profile'` 内部动态 `import()`，消除无谓的全量模块加载与编译。
- **流式参数解析结构惰性初始化（`packages/util/values/src/partial-json.ts`）**：将 `PartialArguments` 的 `#ends`、`#nestedEnds`、`#entries`、`#order`、`#reads` 改为按需惰性分配，并共享冻结的 `EMPTY_KEYS`。
- **工具调用树校验与投影零拷贝化（`packages/client/ui-chat/src/client/conversation-nodes/tool.ts`、`packages/client/ui-trajectory/src/client/trajectory-tool-definition.ts`）**：在 `acceptsEdge` 加入无祖先/无子孙 O(1) 零分配快路径；在 `projectBlock` 与 `projectCall` 使用单 `visited` Set 回溯取代逐层 `new Set(visited)` 克隆，Chat 叶节点共用冻结的 `EMPTY_SUBCALLS`，Trajectory 改用直接 `for` 循环消除中间数组分配。
- **会话时间线索引缓存与装配器快路径（`packages/client/ui-conversation/src/client/conversation/location-index.ts`、`assembler.ts`）**：引入受 `TurnLocation` 对象身份校验保护的 `turnLocationCache` / `stepLocationCache` WeakMap 缓存及 `resolveCoordinates`；为 `indexTurnSeq` 增加 `lastIndexedTurn` / `lastIndexedSeqs` 缓存；在 `rebuild` 与 `appendNonBoundary` 中内联坐标解析并缓存 `lastTurnDraft`/`lastStepDraft`、合并单遍 `changed` 集合计算；在 `assembler.ts` 中对有序窗口跳过拷贝排序、移除每事件 `matchFor` 闭包分配，并在 `acceptMatch` 同 kind 最新上下文命中时跳过键拼接、哈希查表与 `.at(-1)` 调用。

以下均为冻结测试环境（`Node v24.23.0`、`vitest.bench.config.ts` 与 `dsh web` 启动测量）下的真实对比实测：

| 基准项 / 指标 | 原版基线 (Before) | HerciniaFIX (After) | 真实提升幅度 |
| :--- | :--- | :--- | :--- |
| `dsh web` 冷启动（至输出可访问端口） | `10,489.7 ms` | `3,663.9 ms` | **-65.1%**（**2.86× 提速**） |
| `dsh web` 热启动（3 次运行均值） | `3,750.4 ms` | `3,190.2 ms` | **-14.9%**（`3,239.0 / 3,201.4 / 3,130.1 ms`） |
| `createRuntimeResolution()`（694 个包条目） | `1,200.6 ms`（冷启动采样基线） | `118.55 ms` 首次 / `83.43 ms` 热启动均速 | **-90.1%** 首次 / **-93.1%** 热启动 |
| `dsh --version`（冷启动 / `NODE_COMPILE_CACHE` 热启动） | `249.6 ms` / `204.7 ms` | `85.1 ms` / `82.9 ms` | **-65.9%** (**2.93×**) / **-59.5%** |
| `dsh --help`（冷启动 / `NODE_COMPILE_CACHE` 热启动） | `154.4 ms` / `131.2 ms` | `84.6 ms` / `90.8 ms` | **-45.2%** (**1.83×**) / **-30.8%** |
| `conversation-fold/large-window`（`smallFoldMs` / `largeFoldMs`） | `41.6 ms` / `23.2 ms` | `26.9 ms` / `16.0 ms` | **-35.3%** / **-31.0%** |
| `conversation-fold/ptc-dispatch-fan-out`（`foldMs`） | `382.4 ms` | `306.0 ms` | **-20.0%** |
| `conversation-fold/ptc-dispatch-fan-out`（`trajectoryFoldMs`） | `342.5 ms` | `206.5 ms` | **-39.7%**（已落入 `250 ms` 预算内） |
| `conversation-fold/preparing-write`（512 KiB 参数流式发布） | `498.5 ms` (`22.19 MB`) | `361.21 ms` (`20.71 MB`) | **-27.5%**（堆保留 `-6.7%`） |
| `conversation-fold/preparing-bash`（128 KiB 参数流式发布） | `112.7 ms` (`5.87 MB`) | `80.59 ms` (`5.48 MB`) | **-28.5%**（堆保留 `-6.6%`） |
| `conversation-fold/streaming-text-ordinary-4096` | `59.9 ms` | `39.75 ms` | **-33.6%** |
| `conversation-fold/streaming-reasoning-leading-whitespace-4096` | `73.5 ms` | `43.65 ms` | **-40.6%** |
| `conversation-fold/streaming-text-ordinary-16384` | `170.0 ms` | `128.79 ms` | **-24.2%** |
| `conversation-fold/streaming-reasoning-leading-whitespace-16384` | `193.5 ms` | `132.06 ms` | **-31.8%** |
| `user-text` / `session-open`（独立运行） | 64/64 通过 / 基线水平 | 64/64 通过 / 无回退 | **零回退** |

### 4. Windows 安装路径规整与文件释放规则优化

- **许可证归档与 Chromium 语言包裁剪（`apps/desktop/scripts/installer-directories.nsh`、`apps/desktop/scripts/electron-builder-config.mjs`）**：将 7-Zip 安装包许可证（`7zip-installer-LICENSE.txt`、`7zip-installer-COPYING.txt`）及 Electron/Chromium 许可证（`LICENSE.electron.txt`、`LICENSES.chromium.html`）统一收入 `$INSTDIR\licenses\` 子目录；在 Windows `afterPack` 阶段仅保留应用支持语种的 `.pak`（`de`、`en-GB`、`en-US`、`es`、`es-419`、`fr`、`ja`、`pt-BR`、`pt-PT`、`ru`、`zh-CN`、`zh-TW`），裁剪多余语言包文件。
- **暂存目录清扫与安装路径智能补全（`apps/desktop/scripts/installer-directories.nsh`、`apps/desktop/installer/pages.nsh`）**：在 `dshFinishDirectories` 中清扫遗留的 `.new-*` / `.old-*` 相邻暂存目录；在 `InstallerBrowsePath` 浏览目录时，若所选目录尚无 `${APP_EXECUTABLE_FILENAME}` 且未以 `\HerciniaFIX` 或 `\DeepSeek Harness` 结尾，则自动追加 `\HerciniaFIX`，防止文件直接散落于父目录。
- **精简运行时文件排除策略（`apps/desktop/scripts/runtime-file-policy.ts`、`apps/desktop/tests/runtime-file-policy.spec.ts`）**：打包过滤 `.DS_Store`、`Thumbs.db`、`*.ilk`、`*.tlog` 等系统/链接器残留文件，并排除非目标平台的 `@esbuild/*`、`@img/sharp-*` 与 `@koromix/koffi-*` 原生预编译包。

### 5. 官方插件与契约兼容性保障

- 完整保留所有 `--dsw-*` CSS 变量、UI Slot 注册点、Cordis 服务接口与 `ctx.theme` 运行时 API。
- 原封不动保留 `--dsw-static-neutral-bluish-55/90/310/600/700/750/850` 与 `--dsw-alias-illustration-*` 插画专用色板，保证官方及第三方插件界面资产完整渲染。

<a id="run"></a>

## 运行

<a id="run-from-source"></a>

### 从源码运行

如需从仓库源码构建并运行 **HerciniaFIX for DeepSeek harness**：

```sh
git clone https://github.com/<your-account>/HerciniaFIX-for-DeepSeek-harness.git
cd HerciniaFIX-for-DeepSeek-harness
pnpm install --frozen-lockfile
pnpm run build:native-system
pnpm run build:lib
pnpm run build:web
node apps/cli/lib/bin.js web --no-open
```

该命令默认会在 `http://127.0.0.1:3080` 启动 Web UI（传入 `--no-open` 时会在终端打印带本地令牌的访问地址）。更多用法详见上游 [Web UI 指南](docs/user/guide/index.zh.md)。

### 运行时环境变量开关

| 环境变量 | HerciniaFIX 默认行为 | 可选恢复上游行为 |
| :--- | :--- | :--- |
| `DSH_ENABLE_OFFICIAL_UPDATES` | 未设置（禁用官方 Desktop 自动更新） | 设为 `1` 可手动开启官方更新检查 |
| `DSH_TELEMETRY_DISABLED` | 默认 `'1'`（禁用产品遥测） | 设为 `0` 可手动开启产品遥测 |

## 社区与支持

- 上游反馈讨论与插件生态规范请参考 [GitHub Discussions](https://github.com/deepseek-ai/deepseek-harness/discussions) 及 [`dsh-plugin`](https://github.com/topics/dsh-plugin) 话题约定。
- 二次分发请遵循上游品牌资产规范 [BRAND_GUIDELINES.zh.md](BRAND_GUIDELINES.zh.md)。

## 参与贡献

参见 [CONTRIBUTING.md](CONTRIBUTING.zh.md)。

## 开发

请先阅读[开发指南](docs/development.zh.md)与[架构文档](docs/architecture.zh.md)。

`pnpm run dev:web` 会在一个终端里完成构建、启动，并在源码修改时重建 client bundle；`make help` 列出 Web 与 Desktop 对应的 Make target。完整表格见开发指南的「应用命令」一节。

面向 agent：请遵循 [AGENTS.md](AGENTS.md)。

## 引用

本项目基于上游 DeepSeek Harness 定制：

```bibtex
@misc{deepseek-harness2026,
  title={DeepSeek Harness: Everything is a Plugin},
  author={DeepSeek-AI},
  year={2026},
  publisher={GitHub},
  howpublished={\url{https://github.com/deepseek-ai/deepseek-harness}},
}
```

## 许可证

[MIT](LICENSE)

第三方依赖及其许可证见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。

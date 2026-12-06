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
| **视觉与主题风格** | 原版默认 DeepSeek Web / Desktop 配色与动效 | **macOS 27 Golden Gate（液态玻璃）**：SF Pro / SF Mono 字体栈、`cubic-bezier(0.22, 1, 0.36, 1)` 缓动、`6–26px` 圆角、`#007AFF` / `#0A84FF` 系统蓝、`#1c1c1e` 暗色基底与首屏色、`blur(28px) saturate(190%) brightness(1.03)` 浮层模糊及侧栏渐变晕染（支持 `prefers-reduced-transparency` 回退） |
| **热路径运行性能** | 原版全量预加载启动、`PartialArguments` 全量预分配及工具树/折叠热路径重复分配 | 基于 V8 CPU Profile 定向优化：CLI 启动提速 **1.44×–2.93×**，`conversation-fold` 核心折叠场景提速 **20.0%–40.6%** |
| **官方插件兼容性** | 原生 Cordis 内核、Slot、`--dsw-*` CSS 变量、`ctx.theme` | **100% 保留**：完全兼容所有 Cordis 生命周期、服务契约、UI Slot、`ctx.theme` API、`--dsw-*` 变量契约与插画专用色板 |

## 增强点与改动点

### 1. 屏蔽官方更新、远程配置轮询与默认遥测

- **Desktop 更新总开关（`apps/desktop/src/main.ts`）**：将 `DesktopUpdateCoordinator` 的 `enabled` 回调及 `dshMandatoryUpdatePolicy` 配置收口至 `process.env.DSH_ENABLE_OFFICIAL_UPDATES === '1'` 门控下，默认完全关闭官方更新检查与强制更新窗口。
- **Desktop Host 远程配置禁用（`apps/desktop-host/cordis.patch.yml`）**：将 `remote-config` 设为 `disabled: true`，并在 `packages/boot/remote-config/tests/loader.spec.ts` 中覆盖默认禁用与 `disabled: false` 显式启用的断言测试。
- **CLI 与运行时默认静默遥测（`apps/cli/src/profile-boot.ts`）**：`telemetryDisabledEnv` 默认取 `process.env.DSH_TELEMETRY_DISABLED ?? '1'`，默认阻止产品遥测上报。

### 2. macOS 27 (Golden Gate / Liquid Glass) 视觉定制

- **字体、缓动曲线与圆角体系（`packages/client/ui-theme/src/styles/base.css`）**：切换至苹果系统字体栈（`SF Pro Text`、`SF Pro Display`、`SF Mono`），动效调整为 `cubic-bezier(0.22, 1, 0.36, 1)`，圆角阶梯升级为 `6px` / `10px` / `14px` / `18px` / `22px` / `26px`。
- **液态玻璃色彩与质感层次（`packages/client/ui-theme/src/styles/design-platform.css`、`gradient-shadow-text.css`）**：Light/Dark 静态强调色对齐 `#007AFF` / `#0A84FF`，Dark 基底调为 `#1c1c1e`；升级半透明菜单 backdrop-filter（`blur(28px) saturate(190%) brightness(1.03)`）、投影层次、暗色思考块渐变（`#1c1c1e` / `#242428`）以及 Web / darwin 侧栏玻璃 token。
- **零闪烁暗色首屏（`packages/client/ui-theme/src/boot-theme.ts`）**：同步将 `DARK_BACKGROUND` 更新为 `#1c1c1e`，与客户端主题无缝衔接。
- **侧栏环境光晕染（`packages/client/ui-layout/src/client/AppFrame.module.css`）**：在 `.sidebarCol` 叠加 `--dsw-specific-sidebar-wash-*` 背景渐变，保留 `--dsw-specific-sidebar-fill` 契约，并在 `@media (prefers-reduced-transparency: reduce)` 下自动退回纯色填充。

### 3. 基于 V8 CPU Profile 的热点性能优化与实测数据

- **CLI 懒加载与字节码缓存启动（`apps/cli/src/bin.ts`）**：启用 Node 24 `enableCompileCache()`、通过 `readCliVersion()` 本地直读版本号，并将 `@deepseek-ai/dsh-app-boot` 移至 `case 'profile'` 内部动态 `import()`，消除无谓的全量模块加载与编译。
- **流式参数解析结构惰性初始化（`packages/util/values/src/partial-json.ts`）**：将 `PartialArguments` 的 `#ends`、`#nestedEnds`、`#entries`、`#order`、`#reads` 改为按需惰性分配，并共享冻结的 `EMPTY_KEYS`。
- **工具调用树校验与投影零拷贝化（`packages/client/ui-chat/src/client/conversation-nodes/tool.ts`、`packages/client/ui-trajectory/src/client/trajectory-tool-definition.ts`）**：在 `acceptsEdge` 加入无祖先/无子孙 O(1) 零分配快路径；在 `projectBlock` 与 `projectCall` 使用单 `visited` Set 回溯取代逐层 `new Set(visited)` 克隆，Chat 叶节点共用冻结的 `EMPTY_SUBCALLS`，Trajectory 改用直接 `for` 循环消除中间数组分配。
- **会话时间线索引缓存与装配器快路径（`packages/client/ui-conversation/src/client/conversation/location-index.ts`、`assembler.ts`）**：引入受 `TurnLocation` 对象身份校验保护的 `turnLocationCache` / `stepLocationCache` WeakMap 缓存及 `resolveCoordinates`；为 `indexTurnSeq` 增加 `lastIndexedTurn` / `lastIndexedSeqs` 缓存；在 `rebuild` 与 `appendNonBoundary` 中内联坐标解析并缓存 `lastTurnDraft`/`lastStepDraft`、合并单遍 `changed` 集合计算；在 `assembler.ts` 中对有序窗口跳过拷贝排序、移除每事件 `matchFor` 闭包分配，并在 `acceptMatch` 同 kind 最新上下文命中时跳过键拼接、哈希查表与 `.at(-1)` 调用。

以下均为冻结测试环境（`Node v24.23.0`、`vitest.bench.config.ts`）下的真实中位数对比实测：

| 基准项 / 指标 | 原版基线 (Before) | HerciniaFIX (After) | 真实提升幅度 |
| :--- | :--- | :--- | :--- |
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

### 4. 官方插件与契约兼容性保障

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

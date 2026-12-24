<p align="center">
  <img src="docs/images/banner.svg" alt="Multi-Role Kanban Banner" width="100%" />
</p>

<h1 align="center">多角色看板 (Multi-Role Kanban)</h1>

<p align="center">
  面向 <a href="https://github.com/deepseek-ai">DeepSeek Harness (DSH)</a> 的 <strong>轮流回答 &amp; 群聊双模式</strong> 多角色 AI 协作插件<br/>
  每个角色均可绑定专属 DSH 可用模型，并行对比多视角判断，或通过 <code>@</code> 点名展开串行群聊讨论
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@vector4wang/dsh-multirole-kanban"><img src="https://img.shields.io/npm/v/@vector4wang/dsh-multirole-kanban?color=3964FE&logo=npm&label=npm" alt="npm version" /></a>
  <a href="https://www.npmjs.com/package/@vector4wang/dsh-multirole-kanban"><img src="https://img.shields.io/npm/dm/@vector4wang/dsh-multirole-kanban?color=0D9488&label=downloads" alt="npm downloads" /></a>
  <a href="https://github.com/vector4wang/dsh-multirole-kanban/stargazers"><img src="https://img.shields.io/github/stars/vector4wang/dsh-multirole-kanban?color=D97706&logo=github" alt="GitHub stars" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/github/license/vector4wang/dsh-multirole-kanban?color=7C3AED" alt="License" /></a>
  <img src="https://img.shields.io/badge/DSH-Plugin%20v1.1.0-3964FE" alt="DSH Plugin" />
  <img src="https://img.shields.io/badge/node-%3E%3D22.0.0-339933?logo=node.js&logoColor=white" alt="Node.js >= 22" />
</p>

<p align="center">
  <strong>中文</strong> · <a href="./README.en.md">English</a> · <a href="./CHANGELOG.md">更新日志</a> · <a href="https://github.com/vector4wang/dsh-multirole-kanban/issues">反馈建议</a>
</p>

---

## 为什么选择多角色看板？

接到一个模糊需求、要评估一套高风险技术方案、或准备向上级汇报时，单一视角的回答往往容易漏掉盲点。**多角色看板**让你在 DSH 中直接组建一支由不同职能专家与不同模型构成的 AI 智囊团：

| 工作模式 | 适用场景 | 上下文机制 | 回复方式 |
| :--- | :--- | :--- | :--- |
| **⊞ 轮流回答模式** *(Round-Robin)* | 任务拆解、方案多维度对比、独立背靠背评审 | 各角色独立维护多轮对话记忆，互不干扰 | 一键向全部已启用角色**并行流式作答**，支持网格 / 泳道双布局 |
| **@ 群聊模式** *(Group Chat)* | 深度讨论、互相挑刺补充、多角色圆桌推演 | 共享群聊时间线，自动标注 `[用户]` 与 `[其他角色 的发言]` 防串台 | `@` 点名单个或多个角色**按顺序串行接话**，右侧成员栏一键点名/全员接话 |

---

## 界面预览

### 1. 群聊模式 — `@` 点名串行接话 & 角色专属模型

共享聊天时间线 + 右侧群成员栏。深蓝渐变用户气泡配 `@角色` 高亮胶囊，AI 发言带专属色条、可折叠思考过程、耗时与 Token 统计；被后点名的角色会自动结合前面成员的发言进行补充、质疑与落地细化：

![群聊模式预览](docs/images/group-chat.jpg)

### 2. 轮流回答模式 — 多视角并行流式看板

所有已启用角色在网格或全高泳道中并行输出结构化 Markdown，每张卡片顶部可直接切换该角色专属的 DSH 可用模型，并支持单卡停止、重试、放大查看与折叠已关闭角色：

![轮流回答模式预览](docs/images/round-robin.jpg)

### 3. 新版设置页 — 角色管理、模型配置与状态概览

三层式清晰布局：顶部状态概览（启用数 / 专属模型数 / Host 持久化状态 / 运行时语言切换）、实时搜索与配置工具栏、带专属模型下拉与可点击提示词预览的角色卡片，支持拖拽排序与 JSON 导入/导出：

![新版设置页预览](docs/images/settings.jpg)

### 4. 预设角色包 — 一键切换业务场景

内置「上级任务拆解」「需求评审团」「方案 PK 辩论」「线上故障排查」4 套精选角色包，支持**追加**或**替换现有**角色：

![预设角色包预览](docs/images/presets.jpg)

---

## 核心特性

- **双模式自由切换（轮流回答 + 群聊）**：会话级模式标识，侧边栏支持一键新建 `⊞ 轮流回答` 或 `@ 群聊` 对话，空会话顶部可随时切换。
- **丝滑的群聊交互体验**：
  - 磨砂浮动 `@` 补全弹层，支持 `↑ / ↓ / Enter / Tab / Esc` 且兼容中文输入法（IME）；
  - 一次 `@` 多人时实时预览回复顺序并**串行接话**，后者完整承接前者最新结论；
  - 右侧群成员栏展示在线状态、发言次数、正在输入/排队位次，支持一键 `@`、单人**接话**与**全员接话**。
- **角色级 DSH 可用模型自选**：
  - 后端直连 DSH 原生 `llm.listProviders()` / `llm.listModels()` 获取当前全部可用模型目录；
  - 可在**轮流回答卡片头部**、**群聊右侧成员栏**、**设置页角色卡片**、**角色编辑弹窗** 4 处随时为单个角色指定专属模型（例如产品经理用强推理模型、测试工程师用高速性价比模型），留空则跟随全局默认模型；
  - 自动检测失效模型与 `antigravity` Agent 通道并给出直观提示。
- **可控流式生成与推理透明化**：
  - 基于 `AbortController` 实现单卡停止、群聊队列中止与全局「停止全部」，删除会话自动中止后台流防止僵尸写回；
  - 原生透传并渲染可折叠的**思考过程（Reasoning）**面板（流式时自动跟滚并显示实时字数），底部展示耗时与 `input / output / reasoning` Token 统计；
  - 智能自动跟滚：向上回看历史时不会被强行拽回底部，底部浮动「回到底部 / 最新消息」按钮。
- **主持人一键综合总结 & Markdown 导出**：
  - 两种模式均支持一键将当前全部角色观点汇总为 **核心结论 / 共同共识 / 主要分歧与风险 / 建议行动项**；
  - 一键导出整场会话为 `.md` 文件（包含综合总结与 `<details>` 折叠思考过程）。
- **Host 端原子持久化 & 撤销保护**：
  - 默认通过 `/api/multirole-kanban/state` 原子持久化至 `$DSH_HOME/plugins/multirole-kanban/state.json`（突破浏览器 `localStorage` 5MB 上限，首次启动自动迁移历史数据），Host 不可用时平滑降级为本地存储；
  - 删除角色/会话弹出 6 秒**撤销**提示；支持检测并一键清理孤儿历史记录；升级内置模板不会覆盖用户自定义引导词。
- **运行时中英文切换（zh / en）**：自动跟随 DSH 语言设置与系统语言，也可在设置页随时切换 `自动 / 中文 / English`。
- **零外部构建依赖 & 完整自动化测试**：模块化拆分 `src/host/` 与 `src/client/`，内置零依赖打包脚本与 `node:test` 测试套件。

---

## 安装方式

### 方式一：通过 DSH 插件市场安装（推荐）

在 DSH 左侧边栏打开 **插件 → 插件市场**，搜索 **多角色看板** 或 `@vector4wang/dsh-multirole-kanban`，一键安装并启用。

### 方式二：通过命令行安装

```bash
# 从 npm 安装
dsh plugin add @vector4wang/dsh-multirole-kanban

# 或直接从 GitHub 安装
dsh plugin add github:vector4wang/dsh-multirole-kanban
```

### 方式三：本地源码安装（开发调试）

```bash
git clone https://github.com/vector4wang/dsh-multirole-kanban.git
cd dsh-multirole-kanban
npm run build
```

在 DSH 的 **插件** 页面点击「添加插件」指向本地目录并启用，重启 DSH 即可加载完整 Host 路由与前端面板。

---

## 快速上手

1. **打开工作区**：启用插件后，点击 DSH 左侧导航栏的 **多角色看板**。
2. **选择协作模式**：
   - 点击 **`⊞ 轮流回答`** 开启并行多列分析，顶部可切换「网格 / 泳道」布局；
   - 点击 **`@ 群聊`** 开启多人共享时间线，输入 `@` 点名角色或点击右侧成员卡片的「接话 / 全员接话」。
3. **配置角色与专属模型**：前往 DSH **设置 → 多角色看板**，可加载预设角色包、自定义引导词、导入/导出 JSON，或直接在卡片与成员栏内为每个角色挑选不同的 DSH 可用模型。
4. **沉淀与复盘**：讨论结束后点击顶部 **综合总结** 生成主持人结论，点击 **导出 MD** 保存完整会议纪要。

---

## 项目结构

```text
.
├── index.js                 # Host 端入口：注册 /ask、/model、/state 路由
├── src/
│   ├── host/                # Host 模块：constants、history、storage（原子持久化）、ask（SSE & 模型目录）
│   └── client/              # Web 模块：store、api、i18n、presets、export、styles 及各视图组件
├── client.js                # scripts/build-client.mjs 生成的零依赖前端产物
├── scripts/
│   └── build-client.mjs     # 零外部依赖 ESM/CJS 打包脚本
├── tests/                   # node:test 自动化测试（Host + Client）
├── cordis.patch.yml         # DSH bundle 挂载声明
├── locale/                  # 中英文插件元数据（zh.json / en.json）
├── docs/                    # 市场详情文档（DETAIL.md / DETAIL.en.md）与界面截图
├── screenshots.json         # DSH 插件市场截图清单
├── icon.svg                 # 插件矢量图标
└── package.json             # npm 与 DSH 插件清单
```

## 开发与测试

```bash
npm run build           # 将 src/client/ 打包生成 client.js
npm run check           # 对 Host、Client 与构建脚本执行语法检查
npm test                # 运行全部 Host & Client 自动化测试
npm run prepublishOnly  # 完整执行 build -> check -> test
```

## 更新日志

详见 [CHANGELOG.md](./CHANGELOG.md)。

## 开源协议

[MIT](./LICENSE) © [vector4wang](https://github.com/vector4wang)

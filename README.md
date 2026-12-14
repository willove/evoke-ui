# Evoke UI Monorepo

同一设计血统的三个 Vue 3 库：**Evoke UI** 面向官网与营销页，**Evoke Business UI** 面向中后台管理系统，**Evoke Charts** 是零依赖 Canvas 自绘图表库（32 种二维图型 + 三维篇章，透视投影自绘、无需 WebGL）。均基于纯 JS 实现、MIT 开源。

命名空间约定：`ev-*`（evoke-ui 与 evoke-charts，共享 `--ev-*` 令牌面）与 `eb-*`（evoke-business-ui，`--eb-*` 令牌）。

| 包 | 定位 | 文档站 | npm |
|----|------|--------|-----|
| [@wil-works/evoke-ui](packages/evoke-ui) | 官网 / 营销页 / 纯前端站点组件库，明暗双主题与运行时换色 | [evoke-ui.wil-works.com](https://evoke-ui.wil-works.com) | [![npm](https://img.shields.io/npm/v/@wil-works/evoke-ui.svg)](https://www.npmjs.com/package/@wil-works/evoke-ui) |
| [@wil-works/evoke-business-ui](packages/evoke-business-ui) | 中后台管理组件库：120+ 通用、业务与组合组件 | [evoke-business-ui.wil-works.com](https://evoke-business-ui.wil-works.com) | [![npm](https://img.shields.io/npm/v/@wil-works/evoke-business-ui.svg)](https://www.npmjs.com/package/@wil-works/evoke-business-ui) |
| [@wil-works/evoke-charts](packages/evoke-charts) | 零依赖 Canvas 自绘图表库：32 种二维图型 + 三维篇章（柱林 / 折线 / 散点 / 曲面 / 饼环） | [evoke-charts.wil-works.com](https://evoke-charts.wil-works.com) | [![npm](https://img.shields.io/npm/v/@wil-works/evoke-charts.svg)](https://www.npmjs.com/package/@wil-works/evoke-charts) |

---

## Evoke UI — 官网站点组件库

面向官网、落地页与营销页的 Vue 3 组件库：**61 个组件**，排版疏朗、动效轻盈、明暗双主题与运行时换色开箱即用。1.0 默认采用 NG 新版外观（紫灰画布 + 石墨主按钮 + 紫强调色，给 `<html>` 加 `ev-old-theme` 可退回 0.x 旧版外观）。

- **站点区块**：Hero、导航栏、页脚、CTA、Marquee、Logo 墙、时间线、FAQ 等官网高频区块开箱即用
- **主题化**：`EvConfigProvider` 一条语句运行时换主色；明暗模式自动跟随
- **图标**：960+ 内置图标，另支持按需扩展
- **交互细节**：搜索框、快捷键浮层、轮播、视频 / 音频播放器、滚动动效等微交互齐备

```bash
pnpm add @wil-works/evoke-ui
```

```js
import { createApp } from 'vue'
import EvokeUI from '@wil-works/evoke-ui'
import '@wil-works/evoke-ui/styles'

createApp(App).use(EvokeUI).mount('#app')
```

```vue
<template>
  <EvHero reveal title="官网的气质，从首屏开始" description="一套为官网与营销页而生的组件库。">
    <template #actions>
      <EvButton pill>立即开始</EvButton>
    </template>
  </EvHero>
</template>
```

组件 API 与在线示例见[文档站](https://evoke-ui.wil-works.com)。

## Evoke Business UI — 中后台组件库

面向中后台管理界面的 Vue 3 组件库：**120+ 通用与业务组件、32 种 Canvas 自绘图表**，配套在线文档与 9 套完整场景示例。1.0 默认采用新版外观（石墨黑主按钮 + 靛蓝强调色，给 `<html>` 加 `eb-old-theme` 可退回 0.x 旧版外观），支持暗色模式，桌面端（含 Electron）与移动端自适应。

- **组件**：全量注册后以 `<eb-button>`、`<eb-data-table>` 等标签直接使用；虚拟滚动、统计数值、命令面板、新手引导等增强组件齐备
- **业务与组合组件**：应用壳、任务工作区、上下文面板、挂件卡、分列看板、看板卡片；以及表格页、筛选表单、数据表格、状态标签、双行单元格、详情描述、导入导出面板、审计时间线、列设置、用量进度、阶段进度
- **图表**：Canvas 自绘折线 / 柱状 / 饼环 / 雷达 / 漏斗等 32 种图表类型，tooltip、缩放、暗色适配内建，不依赖第三方图形库
- **图标**：441 个常用单色图标内置（含微信 / 支付宝等品牌 Logo），Remix 全量 3229 个按需加载
- **B 端生态**：`usePermission` / `v-permission`、`useTable`、`useClipboard` / `v-copy`、`useFullscreen`、`v-infinite-scroll`
- **运行环境**：无 CDN 请求、模块顶层不访问 window / document，file:// 与 Electron 场景可直接运行

```bash
pnpm add @wil-works/evoke-business-ui
```

```js
import { createApp } from 'vue'
import EvokeBusinessUI from '@wil-works/evoke-business-ui'
import '@wil-works/evoke-business-ui/styles'

createApp(App).use(EvokeBusinessUI).mount('#app')
```

```vue
<template>
  <eb-button type="primary" icon="search" @click="onSearch">搜索</eb-button>
  <eb-data-table title="订单列表" :columns="columns" :data="rows" :total="total" />
</template>
```

组件 API 与在线示例见[文档站](https://evoke-business-ui.wil-works.com)，场景示例可在线浏览后本地运行对应工程。

## 本地开发

```bash
pnpm install

pnpm docs-web:dev    # Evoke UI 文档站（http://localhost:5173）
pnpm docs:dev        # Evoke Business UI 文档站（组件文档 + 在线示例中心）
pnpm docs-charts:dev # Evoke Charts 文档站（二维 + /3d/ 三维篇章）
pnpm demo:charts3d   # Charts 3D playground（三维交互试验场）
pnpm build:eui       # 构建 Evoke UI 产物
pnpm build:ebui      # 构建 Evoke Business UI 产物

pnpm test            # 单元测试
```

Business UI 场景示例（每条命令独立运行一个完整页面）：

| 命令 | 场景 |
|------|------|
| `pnpm example:ebui-dashboard` | 工作台仪表盘（1.0 新版「运营中台」在 `/app.html`） |
| `pnpm example:ebui-crud-list` | 增删改查列表（1.0 新版「会员资产台账」在 `/app.html`） |
| `pnpm example:ebui-step-form` | 分步表单 |
| `pnpm example:ebui-detail` | 订单详情页 |
| `pnpm example:ebui-project` | 项目管理 |
| `pnpm example:ebui-approval` | 报销审批流（0.x 旧版） |
| `pnpm example:ebui-app` | 订单审批（1.0 新版，打开 `/app.html`） |
| `pnpm example:ebui-knowledge` | 知识库 |
| `pnpm example:ebui-ai` | AI 运营助手 |
| `pnpm example:ebui-mobile` | 移动端 |

## 许可证

[MIT](./LICENSE)

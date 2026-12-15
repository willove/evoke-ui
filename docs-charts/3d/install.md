# 安装与引入

## 先厘清：「子入口」是什么、安装时 3D 会不会一起装进来

`@wil-works/evoke-charts` 是**一个 npm 包**。包内通过 `package.json` 的 `exports` 暴露代码入口：

| 入口 | 引入路径 | 对应产物 | 内容 |
| --- | --- | --- | --- |
| 主入口（2D） | `@wil-works/evoke-charts` | `dist/index.mjs` | 全部 2D 图型渲染器、交互、AI 生成引擎 |
| 3D 子入口 | `@wil-works/evoke-charts/3d` | `dist/3d.mjs` | 三维篇章：`EvChart3d` 组件与透视投影渲染管线 |
| 样式 | `@wil-works/evoke-charts/styles` | `dist/evoke-charts.css` | 界面样式（tooltip / 图例 / 占位等） |

这里说的「子入口」是**同一个包内 `exports["./3d"]` 指向的独立构建产物**，不是另一个 npm 包（原先独立的 3D 包已并入本包，不再单独发包）。

由此带来两条结论，分开看就不矛盾：

- **安装层面**：用 2D 或用 3D 都只装 `@wil-works/evoke-charts` 这一个包。包本体是一份 tarball，装进 `node_modules` 后会同时包含 `dist/index.mjs` 与 `dist/3d.mjs`——**磁盘上确实装进了 3D 文件**，不需要（也不存在）另装一个 3D 包；
- **打包层面**：是否把 3D 代码带进你的最终产物，取决于你 `import` 了哪个入口。只写 `import { EvChart } from '@wil-works/evoke-charts'` 的纯 2D 项目，构建工具按入口解析依赖，**不会把 `dist/3d.mjs` 打进 bundle**（主入口不引用 3D 子入口）；只有写了 `import ... from '@wil-works/evoke-charts/3d'` 才会带上三维代码（约 28 KB gzip）。

## 安装

```bash
npm install @wil-works/evoke-charts
# 或
pnpm add @wil-works/evoke-charts
```

唯一 peer 依赖为 Vue 3.5+，无任何第三方运行时依赖。

## 只用二维图表

无需任何额外操作：从主入口引入即可，打包不会包含三维代码。

```js
import { createApp } from 'vue'
import EvokeCharts from '@wil-works/evoke-charts'
import '@wil-works/evoke-charts/styles'
import App from './App.vue'

createApp(App).use(EvokeCharts).mount('#app')
```

## 使用三维图表

同一个包，不需要再装东西；从子入口 `@wil-works/evoke-charts/3d` 引入。

### 全量引入

全局注册 `<EvChart3d>` 组件并加载样式：

```js
import { createApp } from 'vue'
import Charts3d from '@wil-works/evoke-charts/3d'
import '@wil-works/evoke-charts/styles'
import App from './App.vue'

createApp(App).use(Charts3d).mount('#app')
```

### 按需引入

不装插件、在单文件里直接引组件也可以：

```vue
<template>
  <EvChart3d :options="options" :height="360" />
</template>

<script setup>
import { EvChart3d } from '@wil-works/evoke-charts/3d'
import '@wil-works/evoke-charts/styles'

const options = {
  type: 'bar3d',
  labels: ['一月', '二月', '三月'],
  series: [{ name: '销量', data: [120, 200, 150] }],
}
</script>
```

## 与二维图表并排

子入口 `@wil-works/evoke-charts/3d` 与主入口 `@wil-works/evoke-charts` 可同时引入：
两者读取同一套 `--ev-color-series-*` 系列色令牌与同名内置色系（同 id 同色值），
二维图与三维图并排时系列色一致，换主题、切暗色同步跟随。

## 常见问题

- **「只想要 2D，要不要装 3D 包？」** 不用单独装什么：本包就是唯一依赖；只从主入口引入，2D 产物不会带入 3D 代码。
- **「为什么 `node_modules` 里有 `3d.mjs`？」** 同一个 npm 包同时承载两个入口，文件会随之落盘；是否进入你的 bundle 由 `import` 的入口决定，与磁盘文件是否存在无关。
- **「能只装 3D 吗？」** 安装命令相同；只从 `@wil-works/evoke-charts/3d` 引入即可，同样不强制带入 2D 主入口。

## Server-Side Rendering

模块顶层不访问 DOM，Nuxt / Vite SSR 环境可直接引入；画布在客户端挂载后开始绘制。

## 下一步

- 按数据形态挑图型：[总览与选型](/3d/)
- 拖拽、缩放、事件：[相机与交互](/3d/camera)
- 换主题与暗色：[主题接入](/3d/theme)

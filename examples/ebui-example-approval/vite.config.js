import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { resolve } from 'node:path'

const pkgRoot = resolve(__dirname, '../../packages/evoke-business-ui')

/**
 * 源码级 alias：示例工程直接消费组件库源码，改动即时 HMR。
 * 本工程的 pages/*.vue 会被 docs 文档站源码级引入做在线预览，
 * 因此页面组件保持自包含（不依赖 App.vue 提供的上下文）。
 */
export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: [
      {
        find: /^@wil-works\/evoke-business-ui$/,
        replacement: resolve(pkgRoot, 'src/index.js'),
      },
      {
        find: /^@wil-works\/evoke-business-ui\/styles$/,
        replacement: resolve(pkgRoot, 'src/styles/index.css'),
      },
      {
        // <eb-chart> 的样式来自图表独立包；本工程未直接依赖它，经组件库的工作区链接取构建产物
        find: /^@wil-works\/evoke-charts\/styles$/,
        replacement: resolve(pkgRoot, 'node_modules/@wil-works/evoke-charts/dist/evoke-charts.css'),
      },
    ],
  },
  server: {
    port: 8626,
  },
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        app: resolve(__dirname, 'app.html'),
      },
    },
  },
})

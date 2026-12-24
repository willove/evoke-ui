import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'

const here = fileURLToPath(new URL('.', import.meta.url))
const repoRoot = resolve(here, '../..')
const pkg = (name) => resolve(repoRoot, 'packages', name)

/**
 * 确定性运行时验收 harness（私有，不作为产品示例发布）。
 *
 * 三个组件包直接消费源码：骨架、组件与主题令牌的修改在验收时即时生效，不依赖旧的 dist。
 * 端口固定 4176，供 `evoke-agent runtime --base-url http://127.0.0.1:4176` 使用。
 */
export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: [
      {
        find: /^@wil-works\/evoke-business-ui$/,
        replacement: resolve(pkg('evoke-business-ui'), 'src/index.js'),
      },
      {
        find: /^@wil-works\/evoke-business-ui\/styles$/,
        replacement: resolve(pkg('evoke-business-ui'), 'src/styles/index.css'),
      },
      {
        find: /^@wil-works\/evoke-charts$/,
        replacement: resolve(pkg('evoke-charts'), 'src/index.js'),
      },
      {
        find: /^@wil-works\/evoke-charts\/3d$/,
        replacement: resolve(pkg('evoke-charts'), 'src/3d/index.js'),
      },
      {
        find: /^@wil-works\/evoke-charts\/styles$/,
        replacement: resolve(pkg('evoke-charts'), 'dist/evoke-charts.css'),
      },
      {
        find: /^@wil-works\/evoke-ui$/,
        replacement: resolve(pkg('evoke-ui'), 'src/index.js'),
      },
      {
        find: /^@wil-works\/evoke-ui\/styles$/,
        replacement: resolve(pkg('evoke-ui'), 'src/styles/index.css'),
      },
    ],
  },
  server: {
    host: '127.0.0.1',
    port: 4176,
    strictPort: true,
    fs: { allow: [repoRoot] },
  },
  preview: {
    host: '127.0.0.1',
    port: 4176,
    strictPort: true,
  },
})

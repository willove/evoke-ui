import { defineConfig } from 'vitepress'
import type { HeadConfig } from 'vitepress'
import { resolve } from 'node:path'
import llmstxt from 'vitepress-plugin-llms'
import { demoSourcePlugin } from './demo-source.mjs'
import { LEGACY_INTRO_PAGES, resolveExamplePath } from './example-editions.mjs'
import { withHtml } from './withHtml.mjs'
import { getComponentEntries } from '../../packages/evoke-business-ui/scripts/component-entries.mjs'

const pkgRoot = resolve(__dirname, '../../packages/evoke-business-ui')
const chatRoot = resolve(__dirname, '../../packages/evoke-chat')
const chartsRoot = resolve(__dirname, '../../packages/evoke-charts')
const examplesRoot = resolve(__dirname, '../../examples')

/**
 * 文档站入口：单站，挂在根路径 `/`（dist）。
 *
 * 曾经并行过一份 `/old/` 旧版外观存档（pnpm docs:old:build，EB_DOCS_SITE=old），
 * 依赖在 `<html>` 上加 `eb-old-theme` 还原 0.x 取值。旧外观已在业务库 1.1 下线，
 * 这个类不再改变任何取值，存档站只会产出与主站同外观的副本——整条分支已移除，
 * 顶栏的「旧版 / 正式版」切换、`?old=1` 单页预览与 docs:old:* 脚本一并删除。
 */
/** 示例介绍页把 examples/app/ 下的正式版介绍改写到 /examples/<key>，原路径的旧版介绍不进站点 */
const INTRO_REWRITES = { 'examples/app/:page': 'examples/:page' }
const introExcludes = LEGACY_INTRO_PAGES
/** 应用示例版本：只消费正式版 */
const EXAMPLE_EDITION = 'app'

/**
 * 页面里写死的站内地址（HTML 块或行内 HTML 里的 `<a href="/…">`）在编译时补上 .html 与站点前缀，
 * 与主题里的 pageHref 同一写法；Markdown 写法 `[文字](/…)` 的链接由 VitePress 自己处理
 */
function siteBaseAnchors(md) {
  const base = ''
  md.core.ruler.after('inline', 'evoke-site-base-anchors', (state) => {
    const rewrite = (token) => {
      if (token.type === 'html_block' || token.type === 'html_inline') {
        token.content = token.content.replace(
          /(<a\b[^>]*?\shref=")(\/(?!\/)[^"]*)/g,
          (_, head, href) => head + base + withHtml(href),
        )
      }
      // 段落里的行内 HTML（`<a …>文字</a>` 整行）是 inline 令牌的子令牌
      for (const child of token.children ?? []) rewrite(child)
    }
    for (const token of state.tokens) rewrite(token)
  })
}

const head: HeadConfig[] = [['link', { rel: 'icon', type: 'image/svg+xml', href: '/logo.svg' }]]

/**
 * 底座组件子路径（`@wil-works/evoke-business-ui/icon` …）→ 源码文件。
 * 对话家族的整体源码 import 的是这些子路径，若让它们落到 node_modules（= 已构建的
 * dist），文档站就会同时持有两份底座实例——ConfigProvider 的 inject key 是模块级
 * Symbol，两份互不相认，语言/主题会在聊天演示里静默失效。统一指回源码。
 */
const baseEntries = new Map(
  getComponentEntries().map((e) => [e.name, resolve(pkgRoot, 'src', e.file)]),
)

function baseSourceAlias() {
  return {
    name: 'evoke-base-source-alias',
    enforce: 'pre' as const,
    resolveId(source: string) {
      if (source === '@wil-works/evoke-business-ui') return resolve(pkgRoot, 'src/index.js')
      if (source === '@wil-works/evoke-business-ui/styles') return resolve(pkgRoot, 'src/styles/index.css')
      if (source === '@wil-works/evoke-business-ui/locale') return resolve(pkgRoot, 'src/locale/index.js')
      const m = /^@wil-works\/evoke-business-ui\/(.+)$/.exec(source)
      if (m && baseEntries.has(m[1])) return baseEntries.get(m[1])
      return null
    },
  }
}

function exampleEditionAlias() {
  return {
    name: 'evoke-example-edition-alias',
    enforce: 'pre' as const,
    resolveId(source: string) {
      const m = /^@example-page\/([a-z0-9-]+)(\?raw)?$/.exec(source)
      if (!m) return null
      const rel = resolveExamplePath(m[1], EXAMPLE_EDITION)
      if (!rel) return null
      return resolve(examplesRoot, rel) + (m[2] || '')
    },
  }
}

/**
 * Evoke Business UI 文档站
 * 自定义布局（layout: false 于主题内控制），源码级消费组件库（改动即时生效）
 * 注意：VitePress 自带 plugin-vue，勿再手动注入第二个实例（双实例会损坏 SFC 解析）
 */
export default defineConfig({
  lang: 'zh-CN',
  title: 'Evoke Business UI',
  description: '面向中后台管理界面的 Vue3 组件库：通用组件、业务组件与 Canvas 自绘图表',
  head,

  base: '/',
  outDir: '.vitepress/dist',
  cacheDir: '.vitepress/cache',

  /** 示例介绍页的站点分版见文件头部的 INTRO_REWRITES */
  rewrites: INTRO_REWRITES,

  /**
   * NG 的需求、设计与原型是内部工作稿，不进站点：既不生成页面，也不进 llms 汇总。
   * 其中指向 HTML 原型的链接按页面路由校验会判为死链并中断构建。
   * 1.0 新增的组合组件只在正式主站出页；旧版存档站收录的是 0.x 已有的组件，
   * 导航、搜索与总览页在主题里按同一个 mainOnly 标记过滤。
   */
  srcExclude: ['specs/**', ...introExcludes],

  vite: {
    // llms 汇总只出正式主站那一份
    plugins: [llmstxt(), baseSourceAlias(), exampleEditionAlias()],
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
          find: /^@wil-works\/evoke-chat$/,
          replacement: resolve(chatRoot, 'src/index.js'),
        },
        {
          find: /^@wil-works\/evoke-chat\/styles$/,
          replacement: resolve(chatRoot, 'src/styles/index.css'),
        },
        {
          find: /^@wil-works\/evoke-chat\/locale$/,
          replacement: resolve(chatRoot, 'src/locale/index.js'),
        },
        {
          find: /^@wil-works\/evoke-charts$/,
          replacement: resolve(chartsRoot, 'src/index.js'),
        },
      ],
      dedupe: ['vue'],
    },
    server: { fs: { allow: [pkgRoot, chatRoot, chartsRoot, examplesRoot, resolve(__dirname)] } },
  },

  markdown: {
    config(md) {
      md.use(demoSourcePlugin)
      md.use(siteBaseAnchors)
    },
  },

  themeConfig: {
    // 完全自定义主题（theme/index.ts 渲染 DocLayout）
  },
})

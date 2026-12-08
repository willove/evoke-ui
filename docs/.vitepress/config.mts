import { defineConfig } from 'vitepress'
import type { HeadConfig } from 'vitepress'
import { resolve } from 'node:path'
import llmstxt from 'vitepress-plugin-llms'
import { demoSourcePlugin } from './demo-source.mjs'
import { resolveExamplePath } from './example-editions.mjs'
import { getComponentEntries } from '../../packages/evoke-business-ui/scripts/component-entries.mjs'

const pkgRoot = resolve(__dirname, '../../packages/evoke-business-ui')
const chatRoot = resolve(__dirname, '../../packages/evoke-chat')
const chartsRoot = resolve(__dirname, '../../packages/evoke-charts')
const examplesRoot = resolve(__dirname, '../../examples')

/**
 * NG 外观的独立入口
 *
 * 同一套文档按 NG 外观再出一份，挂在站点的 /ng/ 下：站内每个链接都带着 /ng/ 前缀，
 * 从一页点到另一页不会落回默认外观。两份产物部署在同一域名：dist 在根，dist-ng 在 /ng/ 目录。
 *
 * 开发时两套各起一个服务器（pnpm docs:dev 与 pnpm docs:ng:dev），端口不同就是两个源，
 * 顶栏的 NG 徽标要跳到另一套的源下，所以开发态默认填了对端的地址；构建产物同域，留空即可。
 */
const NG_SITE = process.env.EB_DOCS_SITE === 'ng'
/** 应用示例版本：NG 站优先消费 NG 重构版，默认站隔离保留旧版；未来 NG 转 main 时仅需反转此映射 */
const EXAMPLE_EDITION = NG_SITE ? 'ng' : 'legacy'
const DEV = process.env.NODE_ENV !== 'production'
const PEER_ORIGIN = (
  process.env.EB_DOCS_PEER_ORIGIN ??
  (DEV ? (NG_SITE ? 'http://localhost:5173' : 'http://localhost:5174') : '')
).replace(/\/+$/, '')

/** 默认站点的单页预览：地址带 ?ng=1 时，在首屏绘制前挂上 NG 外观的类（分享链接与回归截图用） */
const NG_PREVIEW_BOOTSTRAP =
  "try{if(new URLSearchParams(location.search).get('ng')==='1'){document.documentElement.classList.add('eb-ng-theme')}}catch(e){}"

/** NG 站点的页面带着外观类直接输出：构建时写进静态页，开发时写进页面壳，不靠脚本 */
const withNgHtmlClass = (html: string) => html.replace(/<html(\s|>)/, '<html class="eb-ng-theme"$1')
const ngHtmlClassPlugin = NG_SITE
  ? {
      name: 'evoke-ng-html-class',
      transformIndexHtml: {
        order: 'pre' as const,
        handler: withNgHtmlClass,
      },
    }
  : null

/**
 * 页面里写死的站内地址（HTML 块或行内 HTML 里的 `<a href="/…">`）在编译时补上站点前缀；
 * Markdown 写法 `[文字](/…)` 的链接由 VitePress 自己处理
 */
function siteBaseAnchors(md) {
  const base = NG_SITE ? '/ng' : ''
  md.core.ruler.after('inline', 'evoke-site-base-anchors', (state) => {
    if (!base) return
    const rewrite = (token) => {
      if (token.type === 'html_block' || token.type === 'html_inline') {
        token.content = token.content.replace(/(<a\b[^>]*?\shref=")(\/(?!\/)[^"]*)/g, `$1${base}$2`)
      }
      // 段落里的行内 HTML（`<a …>文字</a>` 整行）是 inline 令牌的子令牌
      for (const child of token.children ?? []) rewrite(child)
    }
    for (const token of state.tokens) rewrite(token)
  })
}

const head: HeadConfig[] = [['link', { rel: 'icon', type: 'image/svg+xml', href: `${NG_SITE ? '/ng' : ''}/logo.svg` }]]
if (!NG_SITE) head.push(['script', { type: 'text/javascript' }, NG_PREVIEW_BOOTSTRAP])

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

  base: NG_SITE ? '/ng/' : '/',
  outDir: NG_SITE ? '.vitepress/dist-ng' : '.vitepress/dist',
  cacheDir: NG_SITE ? '.vitepress/cache-ng' : '.vitepress/cache',

  /** NG 站点的每一页在输出时带上外观类 */
  transformHtml: NG_SITE ? withNgHtmlClass : undefined,

  /**
   * NG 的需求、设计与原型是内部工作稿，不进站点：既不生成页面，也不进 llms 汇总。
   * 其中指向 HTML 原型的链接按页面路由校验会判为死链并中断构建。
   */
  srcExclude: ['ng/**'],

  vite: {
    // llms 汇总只出默认站点那一份
    plugins: [...(NG_SITE ? [] : [llmstxt()]), baseSourceAlias(), exampleEditionAlias(), ngHtmlClassPlugin].filter(Boolean),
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
    /** 这一份是不是 NG 站点 */
    ngSite: NG_SITE,
    /** 顶栏 NG 徽标指向的另一套站点：默认站点上是 NG 站点的地址，NG 站点上是默认站点的地址 */
    ngEntry: `${PEER_ORIGIN}${NG_SITE ? '' : '/ng'}`,
  },
})

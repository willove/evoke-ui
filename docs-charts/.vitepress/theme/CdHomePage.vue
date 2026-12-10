<template>
  <div class="cd-home">
    <!-- 首屏：格线背景 + 左对齐排印 + 精密数字格 + 活图陈列台（与业务文档站首页同语言） -->
    <div class="cd-hero">
      <div class="cd-hero__grid-bg" aria-hidden="true"></div>
      <div class="cd-home__container">
        <div class="cd-hero__top">
          <div class="cd-hero__main">
            <a class="cd-hero__pill" href="/guide/changelog">
              <span class="cd-hero__pill-dot" aria-hidden="true"></span>
              v1.0.0
              <span class="cd-hero__pill-arrow" aria-hidden="true">›</span>
            </a>
            <h1 class="cd-hero__title">Evoke <span class="accent">Charts</span></h1>
            <p class="cd-hero__sub">
              Vue 3 图表库：32 种二维图型与 6 种三维图型，ECharts 风格的 options
              配置式声明，绘制层全部自研 Canvas 2D，不依赖任何第三方图表引擎。
            </p>
            <div class="cd-hero__actions">
              <a class="cd-btn cd-btn--primary" href="/chart/">
                快速上手
                <CdIcon name="arrow-right" :size="14" />
              </a>
              <a class="cd-btn cd-btn--ghost" href="/chart/api">API 参考</a>
              <a class="cd-btn cd-btn--ghost" href="https://www.npmjs.com/package/@wil-works/evoke-charts" target="_blank" rel="noopener">npm 主页</a>
            </div>
            <div class="cd-hero__install">
              <code class="cd-hero__cmd">npm i @wil-works/evoke-charts</code>
              <button class="cd-hero__copy" type="button" @click="copyInstall">{{ copied ? '已复制' : '复制' }}</button>
            </div>
          </div>
          <div class="cd-hero__metrics">
            <div class="cd-metric"><strong>32</strong><span>图表类型</span></div>
            <div class="cd-metric"><strong>6</strong><span>三维图型</span></div>
            <div class="cd-metric"><strong>0</strong><span>第三方运行时依赖（仅 Vue 3 peer）</span></div>
            <div class="cd-metric"><strong>PNG + SVG</strong><span>位图与真矢量双导出</span></div>
          </div>
        </div>

        <!-- 活图陈列台：窗口壳 + 真实 ev-chart（配色随站点 NG 绑定，不写配置即同族） -->
        <div class="cd-stage">
          <div class="cd-stage__chrome">
            <span class="cd-stage__dots" aria-hidden="true"><span></span><span></span><span></span></span>
            <span class="cd-stage__addr">
              <span class="cd-stage__addr-tag">交互演示</span>
              经营月报 · 2026 年度
              <span class="cd-stage__addr-hint">双轴对照 · 图例可点选 · 悬浮看数值</span>
            </span>
            <span class="cd-stage__controls">
              <a class="cd-stage__open" href="/examples/">打开示例中心 <CdIcon name="arrow-right" :size="12" /></a>
            </span>
          </div>
          <div class="cd-stage__body">
            <ev-chart :options="stageOptions" :height="330" />
          </div>
        </div>
      </div>
    </div>

    <!-- 分区速览：精密目录格（共享发丝线） -->
    <div class="cd-section">
      <div class="cd-home__container">
        <h2 class="cd-section__title">分区速览</h2>
        <div class="cd-dir-grid">
          <a class="cd-dir-cell" href="/chart/">
            <span class="cd-dir-cell__top"><strong>图表类型</strong><span class="cd-dir-cell__count">32</span></span>
            <p class="cd-dir-cell__desc">折线、柱状、饼环、热力、K 线、排名变化、河流、小提琴…按数据形态选图。</p>
            <span class="cd-dir-cell__arrow"><CdIcon name="arrow-right" :size="14" /></span>
          </a>
          <a class="cd-dir-cell" href="/3d/">
            <span class="cd-dir-cell__top"><strong>三维图表</strong><span class="cd-dir-cell__count">6</span></span>
            <p class="cd-dir-cell__desc">柱林、空间折线、散点、曲面、饼环、漏斗，拖拽环绕与滚轮缩放。</p>
            <span class="cd-dir-cell__arrow"><CdIcon name="arrow-right" :size="14" /></span>
          </a>
          <a class="cd-dir-cell" href="/chart/interaction">
            <span class="cd-dir-cell__top"><strong>交互与联动</strong></span>
            <p class="cd-dir-cell__desc">图例点选、十字准线、dataZoom 缩放、框选刷选、多图 connect 联动。</p>
            <span class="cd-dir-cell__arrow"><CdIcon name="arrow-right" :size="14" /></span>
          </a>
          <a class="cd-dir-cell" href="/guide/theme">
            <span class="cd-dir-cell__top"><strong>主题接入</strong></span>
            <p class="cd-dir-cell__desc">--ev-* 令牌契约、暗色跟随、八套内置色系一键固定。</p>
            <span class="cd-dir-cell__arrow"><CdIcon name="arrow-right" :size="14" /></span>
          </a>
          <a class="cd-dir-cell" href="/guide/ai">
            <span class="cd-dir-cell__top"><strong>AI 生成</strong></span>
            <p class="cd-dir-cell__desc">表格数据加一句需求自动出 spec，内置校验与提示词构建。</p>
            <span class="cd-dir-cell__arrow"><CdIcon name="arrow-right" :size="14" /></span>
          </a>
          <a class="cd-dir-cell" href="/examples/">
            <span class="cd-dir-cell__top"><strong>案例中心</strong><span class="cd-dir-cell__count">9</span></span>
            <p class="cd-dir-cell__desc">完整场景组合示例：工作台、监控、看板配方，可在线运行。</p>
            <span class="cd-dir-cell__arrow"><CdIcon name="arrow-right" :size="14" /></span>
          </a>
        </div>
      </div>
    </div>

    <!-- 快速上手 -->
    <div class="cd-section">
      <div class="cd-home__container cd-quickstart">
        <h2 class="cd-section__title">快速上手</h2>
        <h3>1. 安装</h3>
        <pre class="cd-home__code"><code v-pre>npm install @wil-works/evoke-charts
# 或
pnpm add @wil-works/evoke-charts</code></pre>
        <h3>2. 引入</h3>
        <pre class="cd-home__code"><code v-pre>import { createApp } from 'vue'
import EvokeCharts from '@wil-works/evoke-charts'
import '@wil-works/evoke-charts/styles'
import App from './App.vue'

const app = createApp(App)
app.use(EvokeCharts) // 全局注册 &lt;EvChart /&gt;
app.mount('#app')</code></pre>
        <h3>3. 在页面中使用</h3>
        <pre class="cd-home__code"><code v-pre>&lt;template&gt;
  &lt;EvChart :options="options" :height="320" /&gt;
&lt;/template&gt;

&lt;script setup&gt;
const options = {
  type: 'line',
  labels: ['一月', '二月', '三月', '四月'],
  series: [{ name: '营收', data: [120, 200, 150, 80] }],
}
&lt;/script&gt;</code></pre>
        <p class="cd-quickstart__more">更多引入方式见<a href="/guide/install">安装与引入</a>，按数据形态挑图见<a href="/chart">总览与选型</a>。</p>
      </div>
    </div>

    <!-- 姊妹库 -->
    <div class="cd-section">
      <div class="cd-home__container">
        <h2 class="cd-section__title">姊妹库</h2>
        <div class="cd-sibling__grid">
          <a class="cd-sibcard cd-sibcard--ui" href="https://evoke-ui.wil-works.com" target="_blank" rel="noopener">
            <div class="cd-sibcard__top">
              <span class="cd-sibcard__icon"><CdIcon name="globe" :size="15" /></span>
              <span class="cd-sibcard__tag">官网级 UI 框架</span>
            </div>
            <strong class="cd-sibcard__name">Evoke UI</strong>
            <p class="cd-sibcard__desc">做官网、落地页与营销页：Clean Navy 设计语言，60 个组件，明暗双主题与运行时换色开箱即用。</p>
            <span class="cd-sibcard__link">访问 Evoke UI 文档 <CdIcon name="arrow-right" :size="13" /></span>
          </a>
          <a class="cd-sibcard cd-sibcard--biz" href="https://evoke-business-ui.wil-works.com" target="_blank" rel="noopener">
            <div class="cd-sibcard__top">
              <span class="cd-sibcard__icon"><CdIcon name="monitor" :size="15" /></span>
            <span class="cd-sibcard__tag">中后台 UI 框架</span>
            </div>
            <strong class="cd-sibcard__name">Evoke Business UI</strong>
            <p class="cd-sibcard__desc">搭中后台管理界面：120+ 通用与业务组件，内嵌同一图表引擎（&lt;eb-chart&gt;），主题与暗色自动跟随组件库。</p>
            <span class="cd-sibcard__link">访问 Business UI 文档 <CdIcon name="arrow-right" :size="13" /></span>
          </a>
        </div>
        <p class="cd-sibling__more">Business UI 的图表接入细节见<a href="/guide/integration">内嵌于组件库</a>。</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'

const copied = ref(false)

async function copyInstall() {
  try {
    await navigator.clipboard.writeText('npm i @wil-works/evoke-charts')
    copied.value = true
    setTimeout(() => { copied.value = false }, 1600)
  } catch {}
}

// 陈列台活图：mixed 双轴（量画柱、率画线）+ 目标虚线——不写 palette，
// 站点宿主已把系列色绑成 NG 八槽，此处即「不写配置即同族」的活示例
const stageOptions = {
  type: 'mixed',
  labels: ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'],
  series: [
    { name: '线上销售（万元）', data: [186, 203, 221, 248, 232, 266, 289, 305, 278, 312, 334, 368], chartType: 'bar', yAxis: 'left' },
    { name: '线下销售（万元）', data: [142, 158, 149, 173, 187, 176, 198, 214, 201, 223, 246, 262], chartType: 'bar', yAxis: 'left' },
    { name: '毛利率（%）', data: [31.2, 32.5, 30.8, 33.6, 34.1, 33.2, 35.4, 36.0, 34.8, 35.6, 36.8, 38.2], chartType: 'line', yAxis: 'right' },
  ],
  yAxisRight: { show: true },
  markLines: [
    { y: 260, label: '月销目标 260 万', style: 'dashed' },
  ],
}
</script>

<!--
  案例 · 更新日志页（观澜 Changelog）
  未套用 product-landing / case-showcase 的原因：经 recipes list --intent "更新日志" 查询无对应配方，
  落地页骨架要求 Bento 与三档定价，不适合按版本时间线组织的日志页。
  结构使用 EvNavbar + EvSection(narrow) + EvTabs + EvTimeline + EvInput，全部宽度走档位令牌。
-->
<template>
  <div id="top" class="cl-page">
    <EvNavbar :items="navItems" logo-text="观澜">
      <template #actions>
        <EvButton size="small" variant="ghost" href="#releases">版本列表</EvButton>
        <EvButton size="small" href="#subscribe">订阅更新</EvButton>
      </template>
    </EvNavbar>

    <EvSection
      id="releases"
      eyebrow="更新日志"
      title="每一次改动，都写清楚为什么"
      description="只记录对排查效率有实际影响的版本变化，不写空洞的「体验优化」。"
      width="narrow"
    >
      <div class="cl-toolbar">
        <EvTabs v-model="activeFilter" :items="filterTabs" size="small" />
        <div class="cl-search"><EvInput v-model="keyword" size="small" placeholder="搜版本号或关键词" /></div>
      </div>
      <p class="cl-count">当前显示 {{ filteredReleases.length }} 个版本</p>
      <EvTimeline v-if="filteredReleases.length" :items="timelineItems" highlight-latest>
        <template #description="{ item }">
          <ul class="cl-list">
            <li v-for="(line, idx) in item.raw.bullets" :key="idx" class="cl-bullet">
              <EvTag size="small" :tone="line.tone">{{ line.kind }}</EvTag>
              <span>{{ line.text }}</span>
            </li>
          </ul>
        </template>
      </EvTimeline>

      <div v-else class="cl-empty">
        <p class="cl-empty__text">没有找到匹配「{{ keyword }}」的版本记录</p>
        <EvButton size="small" variant="soft" @click="clearFilters">清空筛选</EvButton>
      </div>
    </EvSection>

    <EvSection id="subscribe" eyebrow="邮件订阅" title="只在发版时打扰你" width="narrow" align="center">
      <div class="cl-subscribe">
        <template v-if="!subscribed">
          <EvInput v-model="email" placeholder="you@company.com" class="cl-subscribe__input" />
          <EvButton :disabled="!email.includes('@')" @click="subscribed = true">订阅</EvButton>
        </template>
        <template v-else>
          <EvTag tone="success" size="small">已订阅</EvTag>
          <span class="cl-subscribe__done">确认邮件将发送至 {{ email }}</span>
          <EvButton size="small" variant="ghost" @click="subscribed = false">更换邮箱</EvButton>
        </template>
      </div>
      <p v-if="!subscribed" class="cl-hint">每月平均 3 封发版摘要，随时一键退订。</p>
    </EvSection>

    <EvFooter
      soft
      logo-text="观澜"
      slogan="少翻页面，早下判断。"
      copyright="© 2026 观澜科技"
      :columns="footerColumns"
    />
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'

const activeFilter = ref('all')
const keyword = ref('')
const email = ref('dev@acme.cn')
const subscribed = ref(false)

const filterTabs = [
  { label: '全部', value: 'all' },
  { label: '新功能', value: 'feature' },
  { label: '体验改进', value: 'improve' },
  { label: '问题修复', value: 'fix' },
]

const navItems = [
  { label: '更新日志', href: '#top' },
  { label: '版本列表', href: '#releases' },
  { label: '邮件订阅', href: '#subscribe' },
]

const releases = [
  {
    version: 'v2.4.0',
    date: '2026-12-22',
    title: '根因建议可以直接定位到具体接口',
    categories: ['feature', 'improve'],
    bullets: [
      { kind: '新功能', tone: 'primary', text: '异常雷达触发时自动生成候选根因，按相关度排序并附对应链路证据。' },
      { kind: '改进', tone: 'info', text: '服务拓扑支持按业务环境折叠，200 个以上节点的集群也能一屏看清。' },
      { kind: '改进', tone: 'info', text: '部署后基线预热时间从 45 秒缩短到 18 秒。' },
    ],
  },
  {
    version: 'v2.3.2',
    date: '2026-12-15',
    title: '修复跨时区查询窗口偏移的问题',
    categories: ['fix'],
    bullets: [
      { kind: '修复', tone: 'warning', text: '修正夏令时切换期间自定义时间范围多出 1 小时的问题。' },
      { kind: '修复', tone: 'warning', text: '修复 Safari 下拓扑画布缩放后节点文字发虚的情况。' },
    ],
  },
  {
    version: 'v2.3.0',
    date: '2026-12-08',
    title: '白话查链路支持直接导出复盘草稿',
    categories: ['feature', 'improve'],
    bullets: [
      { kind: '新功能', tone: 'primary', text: '自然语言查询结果可一键追加到复盘草稿，自动带上时间范围与过滤条件。' },
      { kind: '改进', tone: 'info', text: 'SQL 执行计划对比新增索引建议提示。' },
    ],
  },
  {
    version: 'v2.2.1',
    date: '2026-11-28',
    title: '降低高基数标签下的查询内存占用',
    categories: ['fix', 'improve'],
    bullets: [
      { kind: '修复', tone: 'warning', text: '修复高基数标签聚合时偶发的分页重复计数。' },
      { kind: '改进', tone: 'info', text: '单查询内存峰值平均下降 31%，大时间窗查询更稳。' },
    ],
  },
]

const filteredReleases = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  return releases.filter((r) => {
    const matchTab = activeFilter.value === 'all' || r.categories.includes(activeFilter.value)
    if (!matchTab) return false
    if (!kw) return true
    const haystack = [r.version, r.title, ...r.bullets.map((b) => b.text)].join(' ').toLowerCase()
    return haystack.includes(kw)
  })
})

const timelineItems = computed(() =>
  filteredReleases.value.map((r) => ({
    date: r.date,
    tag: r.version,
    tagTone: r.version === 'v2.4.0' ? 'primary' : 'neutral',
    title: r.title,
    raw: r,
  })),
)

function clearFilters() {
  activeFilter.value = 'all'
  keyword.value = ''
}

const footerColumns = [
  { title: '产品', links: [{ label: '版本列表', href: '#releases' }, { label: '订阅更新', href: '#subscribe' }] },
  { title: '支持', links: [{ label: '接入文档', href: '#top' }, { label: '服务状态', href: '#top' }] },
]
</script>

<style scoped>
.cl-page {
  min-height: 100%;
  background: var(--ev-bg-page);
  color: var(--ev-text-primary);
}

.cl-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--ev-space-3);
}
.cl-search {
  width: 240px;
  flex: none;
}
.cl-count {
  margin: var(--ev-space-4) 0 0;
  font-size: var(--ev-font-size-xs);
  color: var(--ev-text-secondary);
}

.cl-list {
  list-style: none;
  margin: var(--ev-space-2) 0 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: var(--ev-space-2);
}
.cl-bullet {
  display: flex;
  align-items: flex-start;
  gap: var(--ev-space-2);
  font-size: var(--ev-font-size-sm);
  line-height: 1.7;
  color: var(--ev-text-regular);
}
.cl-bullet :deep(.ev-tag) {
  flex-shrink: 0;
  margin-top: 2px;
}

.cl-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--ev-space-3);
  padding: var(--ev-space-8) var(--ev-space-4);
  border: 1px dashed var(--ev-border-color-dark);
  border-radius: var(--ev-radius-lg);
  background: var(--ev-bg-soft);
}
.cl-empty__text {
  margin: 0;
  color: var(--ev-text-secondary);
  font-size: var(--ev-font-size-sm);
}

.cl-subscribe {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: var(--ev-space-3);
  padding: var(--ev-space-5);
  border-radius: var(--ev-radius-lg);
  background: var(--ev-bg-soft);
}
.cl-subscribe__input {
  flex: 1 1 220px;
  min-width: 200px;
  text-align: left;
}
.cl-subscribe__done {
  font-size: var(--ev-font-size-sm);
  color: var(--ev-text-primary);
}
.cl-hint {
  margin: var(--ev-space-3) 0 0;
  font-size: var(--ev-font-size-xs);
  color: var(--ev-text-secondary);
}
@media (max-width: 640px) {
  .cl-search {
    width: 100%;
  }
}
</style>

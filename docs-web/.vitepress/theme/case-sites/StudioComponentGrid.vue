<!--
  Theme Studio · 组件墙视图
  说明：这不是落地页或业务页面，而是 Theme Studio 用来集中检验同一主题令牌下
  按钮、表单、反馈、数据组件观感的基础组件陈列墙，因此不使用 product-landing 配方。
-->
<template>
  <div class="scg">
    <EvSection
      eyebrow="组件"
      title="同一套令牌，所有组件同步生效"
      description="切换底部工具栏的主色、圆角与明暗，观察下面的组件实时变化。"
      width="default"
      align="center"
    >
      <div class="scg__grid">
        <EvCard class="scg__card">
          <h3 class="scg__card-title">按钮</h3>
          <div class="scg__row">
            <EvButton size="small">主要</EvButton>
            <EvButton size="small" variant="soft">柔和</EvButton>
            <EvButton size="small" variant="outline">描边</EvButton>
            <EvButton size="small" variant="ghost">文字</EvButton>
          </div>
          <div class="scg__row">
            <EvButton size="small" variant="dark">深色</EvButton>
            <EvButton size="small" disabled>禁用</EvButton>
            <EvButton size="small" variant="soft" icon-right="arrow-right">下一步</EvButton>
          </div>
        </EvCard>

        <EvCard class="scg__card">
          <h3 class="scg__card-title">标签与角标</h3>
          <div class="scg__row">
            <EvTag tone="primary">主要</EvTag>
            <EvTag tone="success">成功</EvTag>
            <EvTag tone="warning">警告</EvTag>
            <EvTag tone="danger">危险</EvTag>
            <EvTag tone="neutral">中性</EvTag>
          </div>
          <div class="scg__row">
            <EvTag tone="primary" size="small">2.4 版已发布</EvTag>
            <span class="scg__badge-wrap"><EvButton size="small" variant="outline">消息通知</EvButton><EvBadge :value="6" class="scg__badge" /></span>
          </div>
        </EvCard>

        <EvCard class="scg__card">
          <h3 class="scg__card-title">表单控件</h3>
          <div class="scg__col">
            <EvInput v-model="form.workspace" placeholder="输入工作空间名称" size="small" />
            <div class="scg__row scg__row--between">
              <EvSelect v-model="form.region" :options="regionOptions" size="small" class="scg__select" />
              <label class="scg__switch">
                <EvSwitch v-model="form.autoScale" />
                <span>自动扩容</span>
              </label>
            </div>
            <div class="scg__slider">
              <span class="scg__label">采样率 · {{ form.rate }}%</span>
              <EvSlider v-model="form.rate" :step="5" />
            </div>
          </div>
        </EvCard>

        <EvCard class="scg__card">
          <h3 class="scg__card-title">反馈提示</h3>
          <div class="scg__col">
            <EvAlert title="全部地域运行正常" tone="success">过去 24 小时接入 31 亿条链路，没有丢失批次。</EvAlert>
            <EvAlert title="发版冷却已触发" tone="warning">p99 延迟上升 18% 后，发布已自动暂停。</EvAlert>
          </div>
        </EvCard>

        <EvCard class="scg__card">
          <h3 class="scg__card-title">数据与页签</h3>
          <EvTabs v-model="activeTab" :items="metricTabs" size="small" />
          <div class="scg__stats">
            <EvStatistic :value="activeMetric[0]" label="接入链路数" />
            <EvStatistic :value="activeMetric[1]" label="P99 延迟" />
          </div>
        </EvCard>

        <EvCard class="scg__card">
          <h3 class="scg__card-title">常见问题</h3>
          <EvFaq :items="faqs" :default-open="0" />
        </EvCard>
      </div>
    </EvSection>
  </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'

const form = reactive({
  workspace: 'acme-production',
  region: 'hz',
  autoScale: true,
  rate: 40,
})

const regionOptions = [
  { label: '华东 · 杭州', value: 'hz' },
  { label: '华东 · 上海', value: 'sh' },
  { label: '华南 · 深圳', value: 'sz' },
]

const activeTab = ref('day')
const metricTabs = [
  { label: '24 小时', value: 'day' },
  { label: '7 天', value: 'week' },
  { label: '30 天', value: 'month' },
]
const metricsByTab = {
  day: ['31亿', '38ms'],
  week: ['218亿', '41ms'],
  month: ['920亿', '39ms'],
}
const activeMetric = computed(() => metricsByTab[activeTab.value] || metricsByTab.day)

const faqs = [
  { question: '组件样式从哪里取色？', answer: '组件直接读取 CSS 变量（--ev-*），所以在局部容器上覆盖令牌就能立即生效。' },
  { question: '切换暗色会改变圆角吗？', answer: '不会。圆角档位和颜色模式互不影响，明暗切换时布局尺寸保持稳定。' },
]
</script>

<style scoped>
.scg {
  min-height: 100%;
  background: var(--ev-bg-page);
  color: var(--ev-text-primary);
}
.scg__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--ev-space-4);
  text-align: left;
}
.scg__card-title {
  margin: 0 0 var(--ev-space-4);
  font-size: var(--ev-font-size-lg);
  font-weight: 600;
}
.scg__row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ev-space-2);
}
.scg__row + .scg__row {
  margin-top: var(--ev-space-3);
}
.scg__row--between {
  justify-content: space-between;
}
.scg__col {
  display: flex;
  flex-direction: column;
  gap: var(--ev-space-3);
}
.scg__select {
  flex: 1;
  min-width: 0;
}
.scg__switch {
  display: inline-flex;
  align-items: center;
  gap: var(--ev-space-2);
  font-size: var(--ev-font-size-sm);
  color: var(--ev-text-secondary);
}
.scg__slider {
  display: flex;
  flex-direction: column;
  gap: var(--ev-space-1);
}
.scg__label {
  font-size: var(--ev-font-size-xs);
  color: var(--ev-text-secondary);
}
.scg__badge-wrap {
  position: relative;
  display: inline-flex;
}
.scg__badge {
  position: absolute;
  top: -8px;
  right: -10px;
}
.scg__stats {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--ev-space-4);
  margin-top: var(--ev-space-4);
}
@media (max-width: 860px) {
  .scg__grid {
    grid-template-columns: 1fr;
  }
}
</style>

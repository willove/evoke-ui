<template>
  <div class="cz-wrap">
    <eb-config-provider
      :theme-color="primary"
      :semantic="semantic"
      :density="density"
      :glass="glassOn"
    >
      <!-- 顶部主题参数工具条：主色 / 语义色 / 色板 / 密度 / 材质 -->
      <div class="cz-toolbar" aria-label="主题参数控制">
        <div class="cz-row">
          <span class="cz-label">主色</span>
          <button
            v-for="p in EB_THEME_PRESETS"
            :key="p.value"
            type="button"
            class="cz-swatch"
            :class="{ 'is-active': primary === p.value }"
            :title="p.name"
            :style="{ background: p.value }"
            @click="primary = p.value"
          ></button>
          <input v-model="primary" class="cz-hex" type="text" spellcheck="false" aria-label="主色十六进制值" />
          <input v-model="primary" type="color" class="cz-picker" aria-label="选择主色" />
          <eb-button text size="small" @click="resetThemeParams">重置默认</eb-button>
        </div>

        <div class="cz-row">
          <span class="cz-label">语义色</span>
          <span v-for="(hex, key) in semantic" :key="key" class="cz-semantic">
            <button
              type="button"
              class="cz-swatch cz-swatch--sm"
              :style="{ background: hex }"
              :title="`${key}（点击切换色阶）`"
              @click="cycleSemantic(key)"
            ></button>
            <span class="cz-semantic-key">{{ key }}</span>
          </span>
        </div>

        <div class="cz-row">
          <span class="cz-label">图表色</span>
          <button
            v-for="p in CHART_PALETTES"
            :key="p.name"
            type="button"
            class="cz-palette"
            :class="{ 'is-active': chartPalette === p.name }"
            :title="`数据色板：${p.name}`"
            @click="applyChartPalette(p)"
          >
            <span v-for="(c, i) in p.colors.slice(0, 5)" :key="i" class="cz-palette__chip" :style="{ background: c }"></span>
            <span class="cz-palette__name">{{ p.name }}</span>
          </button>
        </div>

        <div class="cz-row">
          <span class="cz-label">外观</span>
          <eb-segmented v-model="density" :options="densityOptions" size="small" />
          <eb-switch v-model="glassOn" active-text="磨砂玻璃" />
        </div>
      </div>

      <!-- 业务卡片墙：用多列 Masonry 卡片组合预览真实业务上下文 -->
      <div class="cz-wall">
          <!-- 1. 通知偏好：Switch label + description 双行富标签 + footer 柔色动作 -->
          <eb-card class="cz-tile" title="通知偏好" description="选择你希望接收的通知类型。">
            <div class="cz-switches">
              <eb-switch
                v-for="s in notificationItems"
                :key="s.key"
                v-model="notifications[s.key]"
                :label="s.label"
                :description="s.description"
              />
            </div>
            <template #footer>
              <div class="cz-foot">
                <eb-button size="small" variant="soft" type="primary" @click="onSavePrefs">保存偏好</eb-button>
              </div>
            </template>
          </eb-card>

          <!-- 2. 近期交易：圆角方形淡底图标块 + 主/副双行 + 右侧等宽数字 -->
          <eb-card class="cz-tile" title="近期交易" description="最近账户资金变动明细。">
            <ul class="cz-tx">
              <li v-for="tx in transactions" :key="tx.name" class="cz-tx__item">
                <span class="cz-icon-tile" aria-hidden="true">
                  <eb-icon :name="tx.icon" :size="16" />
                </span>
                <span class="cz-tx__text">
                  <strong>{{ tx.name }}</strong>
                  <small>{{ tx.category }}</small>
                </span>
                <span class="cz-tx__amount" :class="{ 'is-income': tx.amount > 0 }">{{ tx.amount > 0 ? '+' : '' }}¥{{ formatMoney(tx.amount) }}</span>
              </li>
            </ul>
          </eb-card>

          <!-- 3. 成员列表：输入框与选择器并排组合 -->
          <eb-card class="cz-tile" title="邀请团队" description="邀请新成员并分配工作空间角色。">
            <div class="cz-invite-list">
              <div v-for="(m, i) in members" :key="i" class="cz-invite-row">
                <eb-input v-model="m.email" type="email" :clearable="false" :aria-label="`成员 ${i + 1} 邮箱`" />
                <eb-select v-model="m.role" :aria-label="`成员 ${i + 1} 角色`" class="cz-role-select" style="width: 92px">
                  <eb-option label="编辑" value="editor" />
                  <eb-option label="查看" value="viewer" />
                </eb-select>
              </div>
            </div>
            <div class="cz-divider" role="separator"><span>或分享邀请链接</span></div>
            <div class="cz-copy-row">
              <eb-input :model-value="inviteLink" readonly aria-label="邀请链接" />
              <eb-button variant="outline" @click="copyLink">复制</eb-button>
            </div>
            <template #footer>
              <div class="cz-foot cz-foot--end">
                <eb-button size="small" variant="outline" @click="onInvite">发送邀请</eb-button>
              </div>
            </template>
          </eb-card>

          <!-- 4. 访客趋势：弱化标签 + 大数值 + subtle 涨跌 Tag + 圆角极简柱图（Visitors 模式） -->
          <eb-card class="cz-tile" :body-style="{ paddingTop: '18px' }">
            <div class="cz-kpi-head">
              <div>
                <div class="cz-kpi-label">近 7 日访客</div>
                <div class="cz-kpi-value">418.2K</div>
              </div>
              <eb-tag type="success" effect="light" size="small" class="cz-kpi-tag">
                <span class="cz-kpi-tag__inner">
                  <eb-icon name="arrow-up" :size="12" aria-hidden="true" />+10%
                </span>
              </eb-tag>
            </div>
            <div class="cz-kpi-chart">
              <eb-chart :options="visitorChart" height="128px" />
            </div>
          </eb-card>

          <!-- 5. 目标进度环：圆头描边环 + 环心主数值/副标双行 + 底部预计信息（Goal 模式） -->
          <eb-card class="cz-tile" title="储蓄目标">
            <div class="cz-goal-ring">
              <eb-progress
                type="circle"
                :percentage="80"
                :width="124"
                :stroke-width="12"
                aria-label="储蓄目标已完成 80%"
              >
                <template #text>
                  <span class="cz-goal-value">¥2.4万</span>
                  <span class="cz-goal-sub">目标 ¥3万</span>
                </template>
              </eb-progress>
            </div>
            <div class="cz-goal-meta">
              <span>预计达成</span>
              <strong>2026 年 10 月</strong>
            </div>
          </eb-card>

          <!-- 6. 资金调拨：标题+说明头、步进/下拉表单、汇总行、footer 柔色主操作（Transfer funds 模式） -->
          <eb-card class="cz-tile" title="资金调拨" description="在企业账户之间划转资金。">
            <div class="cz-transfer-fields">
              <label class="cz-field">
                <span class="cz-field__label">金额</span>
                <eb-input-number
                  v-model="transferAmount"
                  :min="0"
                  :max="100000"
                  :step="100"
                  :precision="2"
                  style="width: 100%"
                />
              </label>
              <label class="cz-field">
                <span class="cz-field__label">转出账户</span>
                <eb-select v-model="transferFrom" style="width: 100%">
                  <eb-option label="基本户 ·8402" value="checking" />
                  <eb-option label="运营备用金 ·1188" value="ops" />
                </eb-select>
              </label>
              <label class="cz-field">
                <span class="cz-field__label">转入账户</span>
                <eb-select v-model="transferTo" style="width: 100%">
                  <eb-option label="高收益储蓄 ·1192" value="savings" />
                  <eb-option label="税费专用户 ·5201" value="tax" />
                </eb-select>
              </label>
              <div class="cz-kv-group">
                <div class="cz-kv"><span>预计到账</span><strong>今天</strong></div>
                <div class="cz-kv"><span>手续费</span><strong>¥0.00</strong></div>
              </div>
            </div>
            <template #footer>
              <div class="cz-foot cz-foot--end">
                <eb-button size="small" variant="soft" type="primary" @click="onTransfer">确认调拨</eb-button>
              </div>
            </template>
          </eb-card>
      </div>
    </eb-config-provider>

    <h2 class="cz-h2">等效配置代码</h2>
    <p class="cz-p">
      上面每一步调整都会同步生成对应的声明式配置，复制到应用根组件即可获得同样的主题。
      组件卸载时会自动移除注入的令牌回到默认主题；需要跨刷新保留用户选择，加
      <code>persist-theme</code>（存档将优先于声明式配置）。
    </p>
    <pre class="cz-code"><code>{{ codeSnippet }}</code></pre>
  </div>
</template>

<script setup>
/**
 * ThemeCustomizer — 主题定制器（/guide/customizer）
 * 主色 / 语义色 / 密度 / 磨砂实时定制 + 真实业务卡片组合墙预览 + 等效配置代码生成。
 * 预览墙使用通知、交易、KPI、目标环、调拨、邀请六类真实业务卡片
 * 检验主题在完整界面上下文中的表现，而不是孤立陈列几枚按钮。
 */
import { ref, reactive, computed } from 'vue'
import { EB_THEME_PRESETS, EbMessage, setSeriesPalette } from '@wil-works/evoke-business-ui'
import { widgetOptions } from '@wil-works/evoke-charts'

const DEFAULT_PRIMARY = '#5a5bdc'
const DEFAULT_SEMANTIC = { success: '#18a85a', warning: '#f2811d', danger: '#e03a4e', info: '#64748b' }

const primary = ref(DEFAULT_PRIMARY)
const semantic = ref({ ...DEFAULT_SEMANTIC })
const density = ref('default')
const glassOn = ref(false)
const densityOptions = [
  { label: '紧凑', value: 'compact' },
  { label: '默认', value: 'default' },
  { label: '宽松', value: 'loose' },
]

function resetThemeParams() {
  primary.value = DEFAULT_PRIMARY
  semantic.value = { ...DEFAULT_SEMANTIC }
  density.value = 'default'
  glassOn.value = false
}

/** 图表数据色板预设（--ev-color-series-1..8，契约与工具来自 evoke-charts） */
const CHART_PALETTES = [
  {
    name: '品牌蓝',
    colors: ['#5A5BDC', '#5AD8A6', '#F6BD16', '#6DC8EC', '#E8684A', '#9270CA', '#FF9D4D', '#5D7092'],
  },
  {
    name: '青碧',
    colors: ['#12A5A0', '#4D8BFF', '#67C23A', '#F6BD16', '#9270CA', '#E8684A', '#6DC8EC', '#5D7092'],
  },
  {
    name: '暖阳',
    colors: ['#F0852B', '#E8684A', '#F6BD16', '#D9539B', '#9270CA', '#12A5A0', '#5D7092', '#6DC8EC'],
  },
  {
    name: '石墨',
    colors: ['#175DFF', '#6C8CFF', '#98B4FF', '#46557A', '#93A5C8', '#2E4470', '#B9C8E8', '#748199'],
  },
]
const chartPalette = ref('品牌蓝')

function applyChartPalette(p) {
  chartPalette.value = p.name
  setSeriesPalette(p.colors)
}

/** 访客柱图：无网格线、圆角柱、单主色与底部基线 */
const visitorChart = computed(() => widgetOptions({
  type: 'bar',
  labels: ['周一', '周二', '周三', '周四', '周五', '周六', '周日'],
  series: [{ name: '访客', data: [40, 65, 52, 80, 60, 95, 72], color: primary.value }],
  borderRadius: 6,
  padding: { top: 12, right: 4, bottom: 24, left: 8 },
  yAxis: { show: false, grid: { show: false } },
  ariaLabel: '近 7 日访客柱状趋势',
}))

const notificationItems = [
  { key: 'tx', label: '交易提醒', description: '入账、提现与转账实时通知。' },
  { key: 'security', label: '安全提醒', description: '异地登录尝试与账号变更。' },
  { key: 'marketing', label: '产品动态', description: '新功能资讯与活动邮件。' },
]
const notifications = reactive({ tx: true, security: true, marketing: false })

const transactions = [
  { name: '平台结算入账', category: '营业收入', icon: 'wallet', amount: 24000 },
  { name: '云服务器续费', category: '基础设施', icon: 'briefcase', amount: -850 },
  { name: '团队差旅报销', category: '行政开支', icon: 'shopping-cart', amount: -642 },
  { name: '软件订阅扣款', category: '工具服务', icon: 'film', amount: -199.9 },
]
function formatMoney(value) {
  return Math.abs(value).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

const members = ref([
  { email: 'alex@evoke.cn', role: 'editor' },
  { email: 'sam@evoke.cn', role: 'viewer' },
])
const inviteLink = 'https://app.evoke.cn/invite/x8f2k'

const transferAmount = ref(1200)
const transferFrom = ref('checking')
const transferTo = ref('savings')

function onSavePrefs() {
  EbMessage.success('通知偏好已保存')
}
function onInvite() {
  EbMessage.success('邀请已发送给当前成员')
}
async function copyLink() {
  try {
    await navigator.clipboard?.writeText(inviteLink)
    EbMessage.success('邀请链接已复制')
  } catch {
    EbMessage.info(`请手动复制：${inviteLink}`)
  }
}
function onTransfer() {
  EbMessage.success(`已提交 ¥${Number(transferAmount.value).toFixed(2)} 调拨申请`)
}

const SEMANTIC_PALETTES = {
  success: ['#18a85a', '#0d9488', '#65a30d', '#059669'],
  warning: ['#f2811d', '#f08c00', '#ca8a04', '#eab308'],
  danger: ['#e03a4e', '#e64980', '#c2410c', '#f5222d'],
  info: ['#64748b', '#7b2ff2', '#175dff', '#475569'],
}

function cycleSemantic(key) {
  const list = SEMANTIC_PALETTES[key]
  const next = list[(list.indexOf(semantic.value[key]) + 1) % list.length]
  semantic.value = { ...semantic.value, [key]: next }
}

const codeSnippet = computed(() => {
  const semanticJson = JSON.stringify(semantic.value)
  const preset = CHART_PALETTES.find((p) => p.name === chartPalette.value)
  const seriesJson = JSON.stringify(preset.colors)
  const lines = [
    '<eb-config-provider',
    `  theme-color="${primary.value}"`,
    `  :semantic='${semanticJson}'`,
    `  :series='${seriesJson}'`,
    `  density="${density.value}"`,
  ]
  if (glassOn.value) lines.push('  glass')
  lines.push('>', '  <router-view />', '</eb-config-provider>')
  return lines.join('\n')
})
</script>

<style scoped>
.cz-wrap {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

/* 工具条：干净的浅底容器卡，与下方白色业务卡片形成层级区分 */
.cz-toolbar {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px 20px;
  background: var(--eb-surface-subtle, #f4f5f7);
  border: 1px solid var(--eb-border-color-light, #e8ebf1);
  border-radius: var(--eb-radius-panel, 8px);
}
.cz-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
}
.cz-label {
  min-width: 52px;
  font-size: 12px;
  font-weight: 500;
  color: var(--eb-text-secondary, #6b7280);
}
.cz-swatch {
  width: 26px;
  height: 26px;
  padding: 0;
  border: 2px solid var(--eb-surface, #fff);
  box-shadow: 0 0 0 1px var(--eb-border-color, #e0e3ea);
  border-radius: 6px;
  cursor: pointer;
}
.cz-swatch--sm {
  width: 20px;
  height: 20px;
  border-radius: 5px;
}
.cz-swatch.is-active {
  box-shadow: 0 0 0 2px var(--eb-color-primary);
}
.cz-hex {
  width: 92px;
  padding: 4px 10px;
  border: 1px solid var(--eb-border-color, #e0e3ea);
  border-radius: 6px;
  background: var(--eb-surface, #fff);
  font-family: var(--bd-mono, monospace);
  font-size: 12px;
  color: var(--eb-text, #111);
}
.cz-picker {
  width: 28px;
  height: 26px;
  padding: 0;
  border: none;
  background: none;
  cursor: pointer;
}
.cz-semantic {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.cz-palette {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 5px 10px;
  border: 1px solid var(--eb-border-color, #e0e3ea);
  border-radius: var(--eb-radius-control, 6px);
  background: var(--eb-surface, #fff);
  cursor: pointer;
}
.cz-palette.is-active {
  border-color: var(--eb-color-primary);
  box-shadow: 0 0 0 3px var(--eb-primary-soft);
}
.cz-palette__chip {
  width: 10px;
  height: 10px;
  border-radius: 3px;
}
.cz-palette__name {
  margin-left: 4px;
  font-size: 12px;
  color: var(--eb-text-secondary, #6b7280);
}
.cz-semantic-key {
  font-size: 12px;
  color: var(--eb-text-secondary, #6b7280);
}

/* 多列 CSS columns Masonry：自动平衡分栏，避免行末留白 */
.cz-wall {
  container-type: inline-size;
  columns: 3;
  column-gap: 20px;
  padding: 20px;
  border-radius: var(--eb-radius-sheet, 12px);
  background: var(--eb-surface-subtle, #f4f5f7);
  border: 1px solid var(--eb-border-color-light, #e8ebf1);
}
.cz-tile {
  width: 100%;
  margin-bottom: 20px;
  break-inside: avoid;
}

/* 通知开关 */
.cz-switches {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

/* 近期交易列表 */
.cz-tx {
  list-style: none;
  margin: 0;
  padding: 0;
}
.cz-tx__item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 0;
}
.cz-tx__item + .cz-tx__item {
  border-top: 1px solid var(--eb-border-color-light, #e8ebf1);
}
.cz-tx__item:first-child {
  padding-top: 2px;
}
.cz-tx__item:last-child {
  padding-bottom: 2px;
}
.cz-icon-tile {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border-radius: var(--eb-radius-control, 6px);
  background: var(--eb-surface-subtle, #f4f5f7);
  color: var(--eb-text-color-primary, #1f2329);
}
.cz-tx__text {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.cz-tx__text strong {
  font-size: 13px;
  font-weight: 500;
  color: var(--eb-text, #111);
}
.cz-tx__text small {
  font-size: 12px;
  color: var(--eb-text-muted, #95959b);
}
.cz-tx__amount {
  font-size: 13px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--eb-text, #111);
}
.cz-tx__amount.is-income {
  color: var(--eb-color-success-dark-2, #128a49);
}

/* 邀请团队 */
.cz-invite-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.cz-invite-row {
  display: flex;
  align-items: center;
  gap: 8px;
}
.cz-invite-row .eb-input {
  flex: 1;
  min-width: 0;
}
.cz-role-select {
  width: 112px;
  flex-shrink: 0;
}
.cz-divider {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 14px 0 10px;
  font-size: 12px;
  color: var(--eb-text-muted, #95959b);
}
.cz-divider::before,
.cz-divider::after {
  content: '';
  flex: 1;
  height: 1px;
  background: var(--eb-border-color-light, #e8ebf1);
}
.cz-copy-row {
  display: flex;
  align-items: center;
  gap: 8px;
}
.cz-copy-row .eb-input {
  flex: 1;
  min-width: 0;
}

/* 卡片底栏统一右/左对齐行 */
.cz-foot {
  display: flex;
  align-items: center;
  width: 100%;
}
.cz-foot--end {
  justify-content: flex-end;
}

/* 访客 KPI */
.cz-kpi-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}
.cz-kpi-label {
  font-size: 12px;
  color: var(--eb-text-secondary, #6b7280);
}
.cz-kpi-value {
  margin-top: 2px;
  font-size: 28px;
  font-weight: 600;
  letter-spacing: -0.02em;
  line-height: 1.15;
  font-variant-numeric: tabular-nums;
  color: var(--eb-text, #111);
}
.cz-kpi-tag {
  flex-shrink: 0;
}
.cz-kpi-tag__inner {
  display: inline-flex;
  align-items: center;
  gap: 2px;
}
.cz-kpi-chart {
  margin-top: 12px;
}

/* 目标进度环 */
.cz-goal-ring {
  display: flex;
  justify-content: center;
  padding: 4px 0 12px;
}
.cz-goal-value {
  font-size: 20px;
  font-weight: 600;
  letter-spacing: -0.02em;
  color: var(--eb-text, #111);
}
.cz-goal-sub {
  font-size: 12px;
  color: var(--eb-text-muted, #95959b);
}
.cz-goal-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
  color: var(--eb-text-secondary, #6b7280);
}
.cz-goal-meta strong {
  font-weight: 500;
  color: var(--eb-text, #111);
}

/* 资金调拨 */
.cz-transfer-fields {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.cz-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.cz-field__label {
  font-size: 12px;
  font-weight: 500;
  color: var(--eb-text-color-primary, #1f2329);
}
.cz-kv-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding-top: 4px;
}
.cz-kv {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
}
.cz-kv span {
  color: var(--eb-text-secondary, #6b7280);
}
.cz-kv strong {
  font-weight: 500;
  color: var(--eb-text, #111);
}

.cz-h2 {
  margin: 8px 0 0;
  font-size: 20px;
  font-weight: 600;
  color: var(--bd-text, var(--eb-text-color-primary));
}
.cz-p {
  margin: 0;
  font-size: 14px;
  line-height: 1.8;
  color: var(--bd-text-secondary, var(--eb-text-color-secondary));
}
.cz-p code,
.cz-wrap code {
  padding: 2px 6px;
  border-radius: 4px;
  background: var(--bd-bg-secondary, var(--eb-fill-color-light));
  font-size: 12px;
  color: var(--eb-color-primary);
}
.cz-code {
  margin: 0;
  padding: 16px 18px;
  overflow-x: auto;
  border-radius: 10px;
  background: var(--bd-bg-secondary, var(--eb-fill-color-light));
  border: 1px solid var(--bd-border-light, var(--eb-border-color-light));
  font-size: 13px;
  line-height: 1.7;
  white-space: pre-wrap;
  color: var(--bd-text, var(--eb-text-color-primary));
}

@container (max-width: 980px) {
  .cz-wall { columns: 2; }
}
@container (max-width: 600px) {
  .cz-wall { columns: 1; padding: 14px; column-gap: 14px; }
}
</style>

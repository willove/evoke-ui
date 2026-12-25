<!--
  案例 · 中文双栏写作台（Editor 视图）
  未套用 product-landing / case-showcase 的原因：经 recipes list --intent "编辑器" / "写作" 查询无对应配方，
  且这是一个工具型编辑器界面，非营销落地页。
  编辑与预览能力直接由 EvMarkdownEditor 提供（原生支持 split 实时双栏与 toggle 单栏切换、格式化工具栏、快捷键），
  外层只补齐文档管理、状态流转、片段插入、复制与恢复初稿等协作场景。
-->
<template>
  <div class="ew-shell">
    <header class="ew-topbar">
      <div class="ew-brand">
        <EvIcon name="file-list" :size="18" class="ew-brand__icon" />
        <span class="ew-brand__name">观澜文档 · 写作台</span>
        <EvSelect v-model="activeDoc.status" :options="statusOptions" size="small" class="ew-status-select" aria-label="文档状态" />
      </div>

      <div class="ew-actions">
        <EvTabs v-model="previewMode" :items="modeItems" size="small" variant="capsule" />
        <EvSelect
          :model-value="''"
          :options="snippetOptions"
          size="small"
          placeholder="插入片段"
          class="ew-snippet-select"
          aria-label="插入 Markdown 片段"
          @update:model-value="insertSnippet"
        />
        <span v-if="notice && notice !== '已复制'" class="ew-notice" role="status">{{ notice }}</span>
        <EvButton size="small" variant="outline" @click="copyAll">{{ notice === '已复制' ? '已复制' : '复制全文' }}</EvButton>
        <EvButton size="small" variant="ghost" @click="resetDraft">恢复初稿</EvButton>
      </div>
    </header>

    <div class="ew-body">
      <aside class="ew-rail" aria-label="文档列表">
        <div class="ew-rail__head">
          <span>团队文档</span>
          <EvTag size="small" tone="neutral">{{ docs.length }} 篇</EvTag>
        </div>
        <ul class="ew-rail__list">
          <li v-for="d in docs" :key="d.id">
            <button type="button" class="ew-doc" :class="{ 'is-active': d.id === activeId }" @click="activeId = d.id">
              <span class="ew-doc__title">{{ d.title }}</span>
              <span class="ew-doc__meta">
                <span>{{ countChars(d.content) }} 字</span>
                <EvTag size="small" :tone="statusTone(d.status)">{{ d.status }}</EvTag>
              </span>
            </button>
          </li>
        </ul>
        <p class="ew-rail__tip">本地草稿自动保留，切视图或换肤不丢失。</p>
      </aside>

      <main class="ew-main">
        <div class="ew-mobile-docs">
          <EvSelect v-model="activeId" :options="docSelectOptions" size="small" aria-label="切换文档" />
        </div>
        <EvMarkdownEditor
          v-model="activeDoc.content"
          :preview="previewMode"
          height="100%"
          class="ew-editor"
          placeholder="在这里输入 Markdown，预览实时更新…"
        />
      </main>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'

const INITIAL_DOCS = [
  {
    id: 'doc-release',
    title: '2.4 版发版公告',
    status: '评审中',
    content: `# 观澜 2.4.0 发版说明

**少看十块看板，快十分钟排障。** 这一版我们把根因建议直接放进了异常雷达，不再让你对着曲线猜原因。

## 重点更新

- **根因直达接口**：告警触发时自动列出最可疑的三个下游依赖，并附上对应的慢请求链路。
- **拓扑按环境折叠**：超过 200 个节点的集群可以按生产、预发分开看。
- **接入提速**：OpenTelemetry 采集器自动发现常见中间件，基线预热从 45 秒降到 18 秒。

## 核心指标对比

| 指标 | 2.3 版 | 2.4 版 |
| :--- | ---: | ---: |
| 基线预热耗时 | 45 秒 | 18 秒 |
| 单查询内存峰值 | 基准 | 下降 31% |
| 误报告警量 | 基准 | 下降 42% |

## 升级命令

\`\`\`bash
# 升级采集器并重启服务，全程不中断流量
guanlan upgrade --to 2.4.0 --rolling
\`\`\`

> 小提示：升级后建议先跑 30 分钟双跑对比，确认新旧指标口径一致再切全量。`,
  },
  {
    id: 'doc-guide',
    title: 'OpenTelemetry 接入指南',
    status: '已定稿',
    content: `# 5 分钟接入 OpenTelemetry

观澜直接兼容标准 OTLP 协议，**不需要改写任何业务代码**。

## 接入三步

1. 在控制台创建项目，拿到接入地址和写入令牌。
2. 设置环境变量 OTEL_EXPORTER_OTLP_ENDPOINT。
3. 启动服务，到拓扑页确认节点已经出现。

## 环境变量配置

\`\`\`bash
export OTEL_EXPORTER_OTLP_ENDPOINT="https://otlp.guanlan.cn:4317"
export OTEL_EXPORTER_OTLP_HEADERS="x-guanlan-token=gl_live_demo"
\`\`\`

## 常见接入问题

| 现象 | 常见原因 | 处理方式 |
| :--- | :--- | :--- |
| 拓扑页一直是空的 | 服务名未配置 | 补上 OTEL_SERVICE_NAME |
| 只有指标没有链路 | 链路采样率设为 0 | 调整采样比到 0.1 以上 |

> 生产环境建议把采样比放在 0.05 到 0.2 之间，观澜会自动保留全部报错链路。`,
  },
  {
    id: 'doc-postmortem',
    title: '线上故障复盘模板',
    status: '草稿',
    content: `# 故障复盘：结算接口延迟突增

## 一句话结论

缓存重连参数调整引发了连接抖动，故障影响约 **14 分钟**，未造成数据丢失。

## 时间线

| 时间 | 事件 | 负责人 |
| :--- | :--- | :--- |
| 20:12 | 配置中心推送连接池新参数 | 值班平台 |
| 20:14 | billing-api p99 延迟突破 300ms | 监控系统 |
| 20:19 | 回滚参数并分批重启实例 | 周航 |
| 20:26 | 各可用区指标恢复正常 | 周航 |

## 根因与改进

- **直接原因**：多个实例在同一秒回收旧连接，集中重连打满缓存代理。
- **改进项**：给客户端重连增加随机退避（Jitter），配置变更强制分批灰度。
- **负责人与期限**：陈一 · 本周五前上线客户端补丁。`,
  },
]

const docs = reactive(INITIAL_DOCS.map((d) => ({ ...d })))
const activeId = ref('doc-release')
const previewMode = ref('split')
const notice = ref('')

// 窄屏默认采用单栏切换模式（编辑/预览页签），避免左右分栏过窄挤压文字
onMounted(() => {
  if (window.innerWidth <= 720) previewMode.value = 'toggle'
})

const activeDoc = computed(() => docs.find((d) => d.id === activeId.value) || docs[0])
const docSelectOptions = computed(() => docs.map((d) => ({ label: d.title, value: d.id })))
const statusOptions = [
  { label: '草稿', value: '草稿' },
  { label: '评审中', value: '评审中' },
  { label: '已定稿', value: '已定稿' },
]
const modeItems = [
  { label: '分栏实时', value: 'split' },
  { label: '单栏切换', value: 'toggle' },
]
const snippetOptions = [
  { label: '接口参数表', value: 'api-table' },
  { label: '故障时间线', value: 'timeline' },
  { label: '升级指引段落', value: 'upgrade' },
]
const SNIPPETS = {
  'api-table': `\n\n### 接口参数说明\n\n| 字段 | 类型 | 必填 | 说明 |\n| :--- | :--- | :---: | :--- |\n| \`trace_id\` | string | 是 | 链路追踪 ID |\n| \`window\` | string | 否 | 统计窗口，默认 1h |\n`,
  timeline: `\n\n### 处理时间线\n\n- **09:00** 监控触发阈值告警，值班同学接单。\n- **09:06** 定位为下游连接池耗尽，执行扩容。\n- **09:12** 核心指标回落到基线区间。\n`,
  upgrade: `\n\n> 升级前请先备份配置快照。滚动重启期间单实例摘流量不超过 10 秒，建议在业务低峰期执行。\n`,
}

function statusTone(status) {
  if (status === '已定稿') return 'success'
  if (status === '评审中') return 'primary'
  return 'neutral'
}

function countChars(text) {
  return (text || '').replace(/\s+/g, '').length
}

let noticeTimer = null
function flash(text) {
  notice.value = text
  if (noticeTimer) clearTimeout(noticeTimer)
  noticeTimer = setTimeout(() => { notice.value = '' }, 1800)
}

function insertSnippet(key) {
  if (!SNIPPETS[key]) return
  activeDoc.value.content = activeDoc.value.content.trimEnd() + SNIPPETS[key]
  flash('已插入片段')
}

async function copyAll() {
  const text = activeDoc.value.content
  try {
    await navigator.clipboard.writeText(text)
  } catch {
    const ta = document.createElement('textarea')
    ta.value = text
    document.body.appendChild(ta)
    ta.select()
    document.execCommand('copy')
    ta.remove()
  }
  flash('已复制')
}

function resetDraft() {
  const initial = INITIAL_DOCS.find((d) => d.id === activeId.value)
  if (initial) activeDoc.value.content = initial.content
  flash('已恢复初稿')
}
</script>

<style scoped>
.ew-shell {
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: var(--ev-bg-soft);
  color: var(--ev-text-primary);
}
.ew-topbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--ev-space-3);
  padding: var(--ev-space-3) var(--ev-space-4);
  background: var(--ev-bg-container);
  border-bottom: 1px solid var(--ev-border-color-light);
}
.ew-brand,
.ew-actions {
  display: flex;
  align-items: center;
  gap: var(--ev-space-2);
  flex-wrap: wrap;
}
.ew-brand__icon {
  color: var(--ev-color-primary);
}
.ew-brand__name {
  font-size: var(--ev-font-size-md);
  font-weight: 600;
}
.ew-status-select {
  width: 100px;
}
.ew-snippet-select {
  width: 118px;
}
.ew-notice {
  font-size: var(--ev-font-size-xs);
  color: var(--ev-color-primary);
  font-weight: 500;
}

.ew-body {
  flex: 1;
  min-height: 0;
  display: flex;
  gap: var(--ev-space-4);
  padding: var(--ev-space-4);
}
.ew-rail {
  width: 216px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  gap: var(--ev-space-3);
  padding: var(--ev-space-3);
  border: 1px solid var(--ev-border-color-light);
  border-radius: var(--ev-radius-lg);
  background: var(--ev-bg-container);
}
.ew-rail__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: var(--ev-font-size-sm);
  font-weight: 600;
}
.ew-rail__list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: var(--ev-space-2);
}
.ew-doc {
  width: 100%;
  text-align: left;
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: var(--ev-space-3);
  border: 1px solid var(--ev-border-color-light);
  border-radius: var(--ev-radius-md);
  background: transparent;
  color: var(--ev-text-primary);
  cursor: pointer;
}
.ew-doc:hover {
  border-color: var(--ev-border-color-dark);
}
.ew-doc.is-active {
  border-color: var(--ev-color-primary);
  background: rgba(var(--ev-color-primary-rgb), 0.06);
}
.ew-doc__title {
  font-size: var(--ev-font-size-sm);
  font-weight: 600;
}
.ew-doc__meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: var(--ev-font-size-xs);
  color: var(--ev-text-secondary);
}
.ew-rail__tip {
  margin: auto 0 0;
  font-size: var(--ev-font-size-xs);
  line-height: 1.5;
  color: var(--ev-text-secondary);
}

.ew-main {
  flex: 1;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
}
.ew-mobile-docs {
  display: none;
  margin-bottom: var(--ev-space-3);
}
.ew-editor {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}
.ew-editor :deep(.ev-md-editor__panes) {
  flex: 1;
  min-height: 0;
  height: 100%;
}
.ew-editor :deep(.ev-md-editor__tab) {
  white-space: nowrap;
}

@media (max-width: 920px) {
  .ew-rail {
    display: none;
  }
  .ew-mobile-docs {
    display: block;
  }
}
</style>

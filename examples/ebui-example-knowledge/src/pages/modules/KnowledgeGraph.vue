<template>
  <div class="kg-page">
    <div class="kg-toolbar">
      <p class="kg-lead">点选节点查看上下游知识关系，点击右侧文档可直接阅读</p>
      <eb-segmented v-model="scope" :options="[{ label: '全部关联', value: 'all' }, { label: '仅一级', value: 'direct' }]" size="small" />
    </div>

    <div class="kg-layout">
      <eb-section-card title="关联结构" :padding="false" class="kg-graph-card">
        <div class="kg-graph">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none">
            <line
              v-for="e in visibleEdges"
              :key="e.from + e.to"
              :x1="nodeById(e.from).x"
              :y1="nodeById(e.from).y"
              :x2="nodeById(e.to).x"
              :y2="nodeById(e.to).y"
              :stroke="isNeighbor(e) ? 'var(--eb-color-primary)' : 'var(--eb-border-strong)'"
              :stroke-width="isNeighbor(e) ? 1.8 : 1"
              vector-effect="non-scaling-stroke"
            />
          </svg>
          <button
            v-for="n in visibleNodes"
            :key="n.id"
            type="button"
            class="kg-node"
            :class="[`kg-node--${n.group}`, { 'is-active': n.id === selectedId, 'is-dim': selectedId && !isNeighborNode(n) && n.id !== selectedId }]"
            :style="{ left: n.x + '%', top: n.y + '%' }"
            @click="selectedId = n.id"
          >
            {{ n.label }}
          </button>
        </div>
        <div class="kg-legend">
          <span><i class="kg-legend__dot kg-legend__dot--core" />核心主题</span>
          <span><i class="kg-legend__dot kg-legend__dot--module" />功能模块</span>
          <span><i class="kg-legend__dot kg-legend__dot--topic" />知识专题</span>
        </div>
      </eb-section-card>

      <eb-section-card class="kg-detail-card">
        <template #header>
          <div class="kg-detail-title">
            <span>{{ selected.label }}</span>
            <eb-tag size="small" effect="plain">{{ groupLabel(selected.group) }}</eb-tag>
          </div>
        </template>
        <div class="kg-detail-body">
          <eb-detail-descriptions :column="1" :border="false" :data="selectedInfo" :items="infoItems" />
          <div class="kg-sub-title">关联知识（{{ neighbors.length }}）</div>
          <div class="kg-links">
            <button v-for="nb in neighbors" :key="nb.id" type="button" class="kg-link" @click="selectedId = nb.id">
              <eb-icon name="arrow-right" :size="12" />
              {{ nb.label }}
            </button>
          </div>
          <div class="kg-sub-title">相关文档（{{ relatedDocs.length }}）</div>
          <div v-if="relatedDocs.length" class="kg-docs">
            <button v-for="doc in relatedDocs" :key="doc.id" type="button" class="kg-doc" @click="emit('open-doc', doc.id)">
              <span>{{ doc.title }}</span>
              <eb-icon name="arrow-right" :size="13" />
            </button>
          </div>
          <div v-else class="kg-nodoc">该节点暂无挂载文档</div>
        </div>
      </eb-section-card>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { graphNodes, graphEdges, articles } from '../mock.js'

const emit = defineEmits(['open-doc'])

const scope = ref('all')
const selectedId = ref('dashboard')

const nodeById = (id) => graphNodes.find((n) => n.id === id) || graphNodes[0]
const selected = computed(() => nodeById(selectedId.value))

const GROUP_LABEL = { core: '核心主题', module: '功能模块', topic: '知识专题' }
const groupLabel = (g) => GROUP_LABEL[g] ?? g

const neighbors = computed(() => {
  const ids = new Set()
  graphEdges.forEach((e) => {
    if (e.from === selectedId.value) ids.add(e.to)
    if (e.to === selectedId.value) ids.add(e.from)
  })
  return [...ids].map(nodeById)
})

const visibleNodes = computed(() =>
  scope.value === 'direct'
    ? graphNodes.filter((n) => n.id === selectedId.value || neighbors.value.some((nb) => nb.id === n.id) || n.group === 'core')
    : graphNodes,
)

const visibleEdges = computed(() => {
  const ids = new Set(visibleNodes.value.map((n) => n.id))
  return graphEdges.filter((e) => ids.has(e.from) && ids.has(e.to))
})

function isNeighbor(edge) {
  return edge.from === selectedId.value || edge.to === selectedId.value
}

function isNeighborNode(node) {
  return neighbors.value.some((nb) => nb.id === node.id)
}

const selectedInfo = computed(() => ({
  label: selected.value.label,
  group: groupLabel(selected.value.group),
  links: neighbors.value.length,
  docs: relatedDocs.value.length,
}))

const infoItems = [
  { prop: 'group', label: '节点类型' },
  { prop: 'links', label: '关联节点' },
  { prop: 'docs', label: '挂载文档' },
]

const relatedDocs = computed(() =>
  articles.filter((a) => a.title.includes(selected.value.label) || a.category.includes(selected.value.label)),
)
</script>

<style scoped>
.kg-page {
  display: flex;
  flex-direction: column;
  gap: var(--eb-space-4);
}
.kg-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--eb-space-3);
}
.kg-lead {
  margin: 0;
  font-size: var(--eb-font-body);
  color: var(--eb-text-secondary);
}
.kg-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.35fr) minmax(300px, 1fr);
  gap: var(--eb-space-4);
  align-items: start;
}
.kg-graph-card,
.kg-detail-card {
  min-height: 440px;
}
.kg-graph {
  position: relative;
  height: 380px;
  background:
    linear-gradient(var(--eb-border) 1px, transparent 1px),
    linear-gradient(90deg, var(--eb-border) 1px, transparent 1px);
  background-size: 25% 25%;
  overflow: hidden;
}
.kg-graph > svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
.kg-node {
  position: absolute;
  transform: translate(-50%, -50%);
  padding: 4px 10px;
  font-size: var(--eb-font-small);
  color: var(--eb-text);
  background: var(--eb-surface);
  border: 1px solid var(--eb-border-strong);
  border-radius: var(--eb-radius-sheet);
  cursor: pointer;
  transition: border-color 0.2s, opacity 0.2s, box-shadow 0.2s;
}
.kg-node:hover {
  border-color: var(--eb-color-primary);
}
.kg-node--core {
  font-weight: 600;
  border-color: var(--eb-color-primary);
}
.kg-node.is-active {
  color: var(--eb-color-primary);
  border-color: var(--eb-color-primary);
  box-shadow: 0 0 0 3px rgba(var(--eb-color-primary-rgb), 0.14);
}
.kg-node.is-dim {
  opacity: 0.42;
}
.kg-legend {
  display: flex;
  gap: var(--eb-space-4);
  padding: var(--eb-space-3) var(--eb-space-4);
  font-size: var(--eb-font-small);
  color: var(--eb-text-secondary);
  border-top: 1px solid var(--eb-border);
}
.kg-legend span {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.kg-legend__dot {
  width: 10px;
  height: 10px;
  box-sizing: border-box;
  border-radius: 50%;
  background: var(--eb-surface);
}
.kg-legend__dot--core {
  border: 2px solid var(--eb-color-primary);
}
.kg-legend__dot--module {
  border: 2px solid var(--eb-text-secondary);
}
.kg-legend__dot--topic {
  border: 1px dashed var(--eb-border-strong);
}
.kg-detail-title {
  display: flex;
  align-items: center;
  gap: var(--eb-space-2);
  font-weight: 600;
  color: var(--eb-text);
}
.kg-sub-title {
  margin: var(--eb-space-4) 0 var(--eb-space-2);
  font-weight: 600;
  font-size: var(--eb-font-body);
  color: var(--eb-text);
}
.kg-links {
  display: flex;
  flex-wrap: wrap;
  gap: var(--eb-space-2);
}
.kg-link {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 10px;
  font-size: var(--eb-font-small);
  color: var(--eb-text-secondary);
  background: var(--eb-surface-subtle);
  border: 0;
  border-radius: var(--eb-radius-sheet);
  cursor: pointer;
}
.kg-link:hover {
  color: var(--eb-color-primary);
  background: var(--eb-primary-soft);
}
.kg-docs {
  display: flex;
  flex-direction: column;
  gap: var(--eb-space-2);
}
.kg-doc {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--eb-space-2);
  padding: var(--eb-space-2) var(--eb-space-3);
  font-size: var(--eb-font-small);
  text-align: left;
  color: var(--eb-text);
  background: var(--eb-surface-subtle);
  border: 0;
  border-radius: var(--eb-radius-control);
  cursor: pointer;
}
.kg-doc:hover {
  color: var(--eb-color-primary);
  background: var(--eb-primary-soft);
}
.kg-nodoc {
  font-size: var(--eb-font-small);
  color: var(--eb-text-muted);
}
@media (max-width: 1100px) {
  .kg-layout {
    grid-template-columns: 1fr;
  }
}
</style>

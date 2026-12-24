<template>
  <div class="dc-page">
    <div class="dc-toolbar">
      <p class="dc-lead">{{ readingDoc ? '正在阅读文档' : '按目录浏览产品手册、接入指南与最佳实践' }}</p>
      <eb-button type="primary" @click="openCreate">
        <eb-icon name="plus" :size="14" />
        新建文档
      </eb-button>
    </div>

    <div class="dc-layout">
      <eb-section-card title="知识目录" :padding="false" class="dc-tree-card">
        <div class="dc-tree-search">
          <eb-input v-model="keyword" placeholder="筛选目录" clearable>
            <template #prefix><eb-icon name="search" :size="14" /></template>
          </eb-input>
        </div>
        <div class="dc-tree-body">
          <eb-tree
            ref="treeRef"
            :data="docTree"
            node-key="id"
            :props="{ label: 'name' }"
            default-expand-all
            highlight-current
            :expand-on-click-node="false"
            :indent="12"
            :filter-node-method="filterNode"
            @node-click="onNodeClick"
          />
        </div>
      </eb-section-card>

      <eb-section-card v-if="!readingDoc" :padding="true" class="dc-list-card">
        <template #header>
          <div class="dc-list-title">
            <span>{{ categoryName }}</span>
            <eb-tag size="small" effect="plain">{{ filteredArticles.length }} 篇</eb-tag>
          </div>
        </template>
        <template #extra>
          <div class="dc-list-tools">
            <eb-input v-model="articleKeyword" placeholder="搜索文档标题或正文" clearable style="width: 210px">
              <template #prefix><eb-icon name="search" :size="14" /></template>
            </eb-input>
            <eb-select v-model="statusFilter" :options="statusOptions" style="width: 120px" />
          </div>
        </template>

        <eb-data-table
          :columns="columns"
          :data="filteredArticles"
          :operations-width="120"
          :operations-fixed="false"
          :show-pagination="false"
          :show-total="false"
        >
          <template #title="{ row }">
            <div class="dc-doc">
              <button type="button" class="dc-doc__name" @click="openDoc(row)">{{ row.title }}</button>
              <div class="dc-doc__meta">{{ row.id }} · 更新于 {{ row.updatedAt }}</div>
            </div>
          </template>
          <template #category="{ row }">
            <eb-tag effect="plain">{{ row.category }}</eb-tag>
          </template>
          <template #author="{ row }">
            <div class="dc-author">
              <eb-avatar :size="22">{{ row.author.slice(0, 1) }}</eb-avatar>
              <span>{{ row.author }}</span>
            </div>
          </template>
          <template #views="{ row }">
            <span class="dc-views">{{ row.views.toLocaleString() }}</span>
          </template>
          <template #status="{ row }">
            <eb-status-tag :value="row.status" :statuses="ARTICLE_STATUS" />
          </template>
          <template #operations="{ row }">
            <div class="dc-ops">
              <eb-button text type="primary" size="small" @click="openDoc(row)">阅读</eb-button>
              <eb-button text size="small" @click="openEdit(row)">编辑</eb-button>
            </div>
          </template>
        </eb-data-table>
      </eb-section-card>

      <eb-section-card v-else class="dc-reader-card">
        <template #header>
          <div class="dc-reader-header">
            <button type="button" class="dc-back-btn" @click="closeReader">
              <eb-icon name="arrow-left" :size="14" />
              返回列表
            </button>
            <span class="dc-reader-header__title">{{ readingDoc.title }}</span>
          </div>
        </template>
        <template #extra>
          <eb-button size="small" @click="openEdit(readingDoc)">编辑文档</eb-button>
        </template>

        <div class="dc-reader-body">
          <div class="dc-reader-path">{{ docPath(readingDoc.category) }}</div>
          <div class="dc-reader-meta">
            <span>作者：{{ readingDoc.author }}</span>
            <span>更新于 {{ readingDoc.updatedAt }}</span>
            <span>阅读 {{ readingDoc.views.toLocaleString() }}</span>
            <eb-status-tag :value="readingDoc.status" :statuses="ARTICLE_STATUS" />
          </div>
          <div class="dc-reader-tags">
            <eb-tag v-for="t in readingDoc.tags" :key="t" size="small" effect="plain">{{ t }}</eb-tag>
          </div>
          <article class="dc-reader-article">
            <p v-for="(paragraph, idx) in readingParagraphs" :key="idx">{{ paragraph }}</p>
          </article>
        </div>
      </eb-section-card>
    </div>

    <eb-dialog v-model="editVisible" title="编辑文档" width="640px">
      <eb-form :model="editForm" label-width="72px">
        <eb-form-item label="标题">
          <eb-input v-model="editForm.title" maxlength="60" show-word-limit />
        </eb-form-item>
        <eb-form-item label="正文">
          <eb-textarea v-model="editForm.content" :rows="10" placeholder="段落之间用空行分隔" />
        </eb-form-item>
      </eb-form>
      <template #footer>
        <eb-button @click="editVisible = false">取消</eb-button>
        <eb-button type="primary" @click="saveEdit">保存修改</eb-button>
      </template>
    </eb-dialog>

    <eb-dialog v-model="createVisible" title="新建文档" width="640px">
      <eb-form :model="createForm" label-width="72px">
        <eb-form-item label="所属目录">
          <eb-select v-model="createForm.category" style="width: 240px">
            <eb-option v-for="c in categoryOptions" :key="c" :label="c" :value="c" />
          </eb-select>
        </eb-form-item>
        <eb-form-item label="标题">
          <eb-input v-model="createForm.title" placeholder="输入清晰的文档标题" maxlength="60" show-word-limit />
        </eb-form-item>
        <eb-form-item label="正文">
          <eb-textarea v-model="createForm.content" :rows="8" placeholder="输入文档正文，段落之间用空行分隔" />
        </eb-form-item>
      </eb-form>
      <template #footer>
        <eb-button @click="createVisible = false">取消</eb-button>
        <eb-button type="primary" @click="saveCreate">创建文档</eb-button>
      </template>
    </eb-dialog>
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { EbMessage } from '@wil-works/evoke-business-ui'
import { docTree, articles, ARTICLE_STATUS } from '../mock.js'

const keyword = ref('')
const treeRef = ref(null)
const categoryId = ref(null)
const articleKeyword = ref('')
const statusFilter = ref('all')
const readingId = ref(null)

watch(keyword, (value) => treeRef.value?.filter(value))

function filterNode(value, data) {
  return !value || data.name.includes(value)
}

function onNodeClick(data) {
  categoryId.value = categoryId.value === data.id ? null : data.id
  readingId.value = null
}

function findNode(list, id) {
  for (const node of list) {
    if (node.id === id) return node
    const hit = findNode(node.children || [], id)
    if (hit) return hit
  }
  return null
}

function collectSubtreeNames(node, out) {
  out.add(node.name)
  ;(node.children || []).forEach((child) => collectSubtreeNames(child, out))
  return out
}

const categoryName = computed(() => {
  if (!categoryId.value) return '全部文档'
  const found = findNode(docTree, categoryId.value)
  return found ? `分类：${found.name}` : '全部文档'
})

const statusOptions = [{ label: '全部状态', value: 'all' }, ...ARTICLE_STATUS]

const filteredArticles = computed(() => {
  const node = categoryId.value ? findNode(docTree, categoryId.value) : null
  const names = node ? collectSubtreeNames(node, new Set()) : null
  const kw = articleKeyword.value.trim()
  return articles.filter((a) => {
    const hitCat = !names || names.has(a.category)
    const hitKeyword = !kw || a.title.includes(kw) || (a.content || '').includes(kw)
    const hitStatus = statusFilter.value === 'all' || a.status === statusFilter.value
    return hitCat && hitKeyword && hitStatus
  })
})

const readingDoc = computed(() => articles.find((a) => a.id === readingId.value) || null)
const readingParagraphs = computed(() => (readingDoc.value?.content || '').split(/\n{2,}/).filter(Boolean))

function openDoc(doc) {
  const target = articles.find((a) => a.id === doc.id)
  if (!target) return
  target.views += 1
  readingId.value = target.id
}

function openDocById(docId) {
  const target = articles.find((a) => a.id === docId)
  if (target) openDoc(target)
}

function closeReader() {
  readingId.value = null
}

function docPath(category) {
  const trail = []
  function walk(nodes, path) {
    for (const node of nodes) {
      const next = [...path, node.name]
      if (node.name === category) {
        trail.push(next)
        return
      }
      if (node.children) walk(node.children, next)
    }
  }
  walk(docTree, [])
  return `知识空间 / ${(trail[0] || ['产品手册', category]).join(' / ')}`
}

const editVisible = ref(false)
const editForm = reactive({ id: '', title: '', content: '' })

function openEdit(row) {
  Object.assign(editForm, { id: row.id, title: row.title, content: row.content || '' })
  editVisible.value = true
}

function todayStr() {
  return new Date().toISOString().slice(0, 10)
}

function saveEdit() {
  if (!editForm.title.trim()) {
    EbMessage.warning('文档标题不能为空')
    return
  }
  if (!editForm.content.trim()) {
    EbMessage.warning('请填写文档正文')
    return
  }
  const target = articles.find((a) => a.id === editForm.id)
  if (!target) return
  target.title = editForm.title.trim()
  target.content = editForm.content.trim()
  target.updatedAt = todayStr()
  editVisible.value = false
  EbMessage.success('文档已保存并同步到列表')
}

const createVisible = ref(false)
const createForm = reactive({ category: '数据看板', title: '', content: '' })

function collectLeafNames(list, out) {
  for (const node of list) {
    if (node.children?.length) collectLeafNames(node.children, out)
    else out.add(node.name)
  }
  return out
}

const categoryOptions = computed(() => {
  const names = collectLeafNames(docTree, new Set())
  articles.forEach((a) => names.add(a.category))
  return [...names]
})

function openCreate() {
  Object.assign(createForm, { category: categoryOptions.value[0] || '数据看板', title: '', content: '' })
  createVisible.value = true
}

function saveCreate() {
  if (!createForm.title.trim() || !createForm.content.trim()) {
    EbMessage.warning('请填写文档标题和正文')
    return
  }
  const nextNum = Math.max(...articles.map((a) => Number(String(a.id).replace(/\D/g, '')) || 0)) + 1
  articles.unshift({
    id: `KB-${nextNum}`,
    title: createForm.title.trim(),
    category: createForm.category,
    author: '林晓',
    views: 0,
    status: 'published',
    updatedAt: todayStr(),
    tags: [createForm.category],
    content: createForm.content.trim(),
  })
  categoryId.value = null
  articleKeyword.value = ''
  statusFilter.value = 'all'
  readingId.value = null
  createVisible.value = false
  EbMessage.success('文档已创建并发布到所选目录')
}

const columns = [
  { prop: 'title', label: '文档标题', slot: 'title', minWidth: 220 },
  { prop: 'category', label: '分类', slot: 'category', width: 98 },
  { prop: 'author', label: '作者', slot: 'author', width: 102 },
  { prop: 'views', label: '浏览量', slot: 'views', align: 'right', width: 82 },
  { prop: 'status', label: '状态', slot: 'status', width: 88 },
]

defineExpose({ openDocById })
</script>

<style scoped>
.dc-page {
  display: flex;
  flex-direction: column;
  gap: var(--eb-space-4);
}
.dc-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--eb-space-3);
}
.dc-lead {
  margin: 0;
  font-size: var(--eb-font-body);
  color: var(--eb-text-secondary);
}
.dc-layout {
  display: grid;
  grid-template-columns: 248px minmax(0, 1fr);
  gap: var(--eb-space-4);
  align-items: start;
}
.dc-tree-card,
.dc-list-card {
  min-height: 420px;
}
.dc-tree-search {
  padding: var(--eb-space-3) var(--eb-space-3) var(--eb-space-1);
}
.dc-tree-body {
  padding: var(--eb-space-2) var(--eb-space-2) var(--eb-space-3);
}
.dc-list-title {
  display: flex;
  align-items: center;
  gap: var(--eb-space-2);
  font-weight: 600;
  color: var(--eb-text);
}
.dc-list-tools {
  display: flex;
  align-items: center;
  gap: var(--eb-space-2);
}
.dc-views {
  font-variant-numeric: tabular-nums;
}
.dc-ops {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  white-space: nowrap;
}
.dc-doc__name {
  display: block;
  max-width: 100%;
  padding: 0;
  overflow: hidden;
  font: inherit;
  font-weight: 600;
  color: var(--eb-text);
  text-align: left;
  text-overflow: ellipsis;
  white-space: nowrap;
  background: transparent;
  border: 0;
  cursor: pointer;
}
.dc-doc__name:hover {
  color: var(--eb-color-primary);
}
.dc-doc__meta {
  margin-top: 4px;
  font-size: var(--eb-font-small);
  color: var(--eb-text-muted);
}
.dc-author {
  display: inline-flex;
  align-items: center;
  gap: var(--eb-space-2);
}
.dc-reader-header {
  display: flex;
  align-items: center;
  gap: var(--eb-space-3);
  min-width: 0;
}
.dc-back-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 8px;
  color: var(--eb-text-secondary);
  font-size: var(--eb-font-body);
  background: transparent;
  border: 0;
  border-radius: var(--eb-radius-control);
  cursor: pointer;
  flex-shrink: 0;
}
.dc-back-btn:hover {
  color: var(--eb-color-primary);
  background: var(--eb-surface-hover);
}
.dc-reader-header__title {
  overflow: hidden;
  font-size: var(--eb-font-body);
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dc-reader-body {
  max-width: 780px;
}
.dc-reader-path {
  font-size: var(--eb-font-small);
  color: var(--eb-text-muted);
}
.dc-reader-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--eb-space-4);
  margin-top: var(--eb-space-3);
  font-size: var(--eb-font-small);
  color: var(--eb-text-secondary);
}
.dc-reader-tags {
  display: flex;
  gap: var(--eb-space-2);
  margin-top: var(--eb-space-4);
}
.dc-reader-article {
  margin-top: var(--eb-space-5);
  padding-top: var(--eb-space-5);
  border-top: 1px solid var(--eb-border);
}
.dc-reader-article p {
  margin: 0 0 var(--eb-space-4);
  font-size: var(--eb-font-body);
  line-height: 1.85;
  color: var(--eb-text);
}
@media (max-width: 960px) {
  .dc-layout {
    grid-template-columns: 1fr;
  }
  .dc-list-tools {
    flex-wrap: wrap;
  }
}
</style>

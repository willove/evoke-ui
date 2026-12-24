<template>
  <div class="tpl-catalog">
    <div class="tpl-catalog__toolbar">
      <eb-segmented v-model="activeKind" :options="filters" size="small" />
      <span class="tpl-catalog__count" aria-live="polite">{{ filteredItems.length }} / {{ items.length }} 个起点</span>
    </div>

    <div class="tpl-catalog__list">
      <article v-for="item in filteredItems" :key="item.key" class="tpl-row" :data-kind="item.kind">
        <div class="tpl-row__main">
          <div class="tpl-row__identity">
            <div class="tpl-row__heading">
              <a
                v-if="item.guidePath"
                class="tpl-row__title"
                :href="pageHref(item.guidePath)"
                @click.prevent="go(item.guidePath)"
              >{{ item.name }}</a>
              <span v-else class="tpl-row__title">{{ item.name }}</span>
              <span class="tpl-tag">{{ item.kindLabel }}</span>
            </div>
            <p class="tpl-row__summary">{{ item.summary }}</p>
          </div>
        </div>

        <div class="tpl-row__actions">
          <a
            v-if="item.livePath"
            class="tpl-action tpl-action--accent"
            :href="pageHref(item.livePath)"
            @click.prevent="go(item.livePath)"
          >预览</a>
          <a
            v-if="item.guidePath"
            class="tpl-action"
            :href="pageHref(item.guidePath)"
            @click.prevent="go(item.guidePath)"
          >说明</a>
          <a class="tpl-action" :href="item.sourceUrl" target="_blank" rel="noopener noreferrer">源码</a>
        </div>

        <details class="tpl-row__details">
          <summary>设计要点与运行边界</summary>
          <div class="tpl-row__detail-body">
            <p class="tpl-row__design">{{ item.designNote }}</p>
            <p class="tpl-row__features">{{ item.features.join(' · ') }}</p>
            <p class="tpl-row__boundary"><strong>边界：</strong>{{ item.boundary }}</p>
            <p v-if="item.previewHint" class="tpl-row__hint">{{ item.previewHint }}</p>
            <div v-if="item.runCommand" class="tpl-command">
              <code>{{ item.runCommand }}</code>
              <button type="button" class="tpl-command__copy" @click="copyCommand(item)">
                {{ copiedKey === item.key ? '已复制' : '复制命令' }}
              </button>
            </div>
            <div v-else class="tpl-row__skeleton-links">
              <a :href="pageHref('/guide/agent')" @click.prevent="go('/guide/agent')">用 Agent 配方生成业务页</a>
              <span aria-hidden="true">·</span>
              <a :href="item.sourceFileUrl" target="_blank" rel="noopener noreferrer">查看骨架源码</a>
            </div>
          </div>
        </details>
      </article>
    </div>
  </div>
</template>

<script setup>
/**
 * TemplateCatalog — 模板工程目录
 * 以工程索引行列表承载主路径「预览 / 说明 / 源码」，
 * 设计要点、数据边界与运行命令收进折叠层按需查看。
 */
import { computed, onBeforeUnmount, ref } from 'vue'
import { useRouter, withBase } from 'vitepress'
import { pageHref } from './pageHref.js'
import { TEMPLATE_CATALOG, TEMPLATE_FILTERS } from '../templates.mjs'

const items = TEMPLATE_CATALOG
const filters = TEMPLATE_FILTERS
const activeKind = ref('all')
const copiedKey = ref('')
const router = useRouter()
let resetTimer = null

const filteredItems = computed(() =>
  activeKind.value === 'all' ? items : items.filter((item) => item.kind === activeKind.value),
)

function go(path) {
  router.go(withBase(path))
}

async function copyCommand(item) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(item.runCommand)
    } else {
      const textarea = document.createElement('textarea')
      textarea.value = item.runCommand
      textarea.style.position = 'fixed'
      textarea.style.opacity = '0'
      document.body.appendChild(textarea)
      textarea.select()
      document.execCommand?.('copy')
      textarea.remove()
    }
    copiedKey.value = item.key
    clearTimeout(resetTimer)
    resetTimer = setTimeout(() => {
      copiedKey.value = ''
    }, 2000)
  } catch {
    copiedKey.value = ''
  }
}

onBeforeUnmount(() => clearTimeout(resetTimer))
</script>

<style scoped>
.tpl-catalog {
  margin: var(--eb-space-5, 20px) 0 var(--eb-space-8, 32px);
  color: var(--eb-text-color-primary, #111827);
}

.tpl-catalog__toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--eb-space-4, 16px);
  padding-bottom: var(--eb-space-4, 16px);
  border-bottom: 1px solid var(--eb-border-color, #e0e3ea);
}

.tpl-catalog__count {
  flex-shrink: 0;
  font-size: 12px;
  color: var(--eb-text-secondary, #6b7280);
}

.tpl-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: var(--eb-space-2, 8px) var(--eb-space-4, 16px);
  align-items: center;
  padding: var(--eb-space-4, 16px) 0;
  border-bottom: 1px solid var(--eb-border-color-light, #e8ebf1);
}

.tpl-row__identity {
  min-width: 0;
}

.tpl-row__heading {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--eb-space-2, 8px) var(--eb-space-3, 12px);
}

.tpl-row__title {
  font-size: 14px;
  font-weight: 600;
  line-height: 1.5;
  color: var(--eb-text-color-primary, #111827);
  text-decoration: none;
}

a.tpl-row__title:hover {
  color: var(--eb-color-primary, #5a5bdc);
}

.tpl-tag {
  display: inline-flex;
  align-items: center;
  padding: 1px 7px;
  border-radius: var(--eb-radius-small, 4px);
  background: var(--eb-surface-subtle, #f4f5f7);
  font-size: 11px;
  font-weight: 400;
  line-height: 1.6;
  color: var(--eb-text-secondary, #6b7280);
  white-space: nowrap;
}

.tpl-row[data-kind='skeleton'] .tpl-tag {
  background: transparent;
  border: 1px dashed var(--eb-border-color, #e0e3ea);
}

.tpl-row__summary {
  margin: 4px 0 0;
  font-size: 13px;
  line-height: 1.5;
  color: var(--eb-text-secondary, #6b7280);
}

.tpl-row__actions {
  display: flex;
  align-items: center;
  gap: var(--eb-space-2, 8px);
}

.tpl-action {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 40px;
  padding: 4px 10px;
  border-radius: var(--eb-radius-control, 6px);
  font-size: 13px;
  line-height: 1.5;
  color: var(--eb-text-color-primary, #111827);
  text-decoration: none;
  transition: background-color 0.15s ease;
}

.tpl-action:hover {
  background: var(--eb-surface-subtle, #f4f5f7);
}

.tpl-action--accent {
  color: var(--eb-color-primary-dark-2, #4a4bd0);
  font-weight: 500;
}

.tpl-row__details {
  grid-column: 1 / -1;
}

.tpl-row__details summary {
  display: inline-flex;
  width: fit-content;
  padding: 2px 0;
  color: var(--eb-text-secondary, #6b7280);
  font-size: 12px;
  cursor: pointer;
  user-select: none;
}

.tpl-row__details summary:hover {
  color: var(--eb-color-primary, #5a5bdc);
}

.tpl-row__detail-body {
  margin-top: var(--eb-space-2, 8px);
  padding: var(--eb-space-3, 12px) var(--eb-space-4, 16px);
  background: var(--eb-surface-subtle, #f4f5f7);
  border-radius: var(--eb-radius-control, 6px);
}

.tpl-row__design {
  margin: 0 0 var(--eb-space-2, 8px);
  color: var(--eb-text-color-primary, #111827);
  line-height: 1.6;
}

.tpl-row__features,
.tpl-row__boundary,
.tpl-row__hint {
  margin: 0 0 var(--eb-space-2, 8px);
  font-size: 12px;
  line-height: 1.6;
  color: var(--eb-text-secondary, #6b7280);
}

.tpl-command {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--eb-space-3, 12px);
  padding: var(--eb-space-2, 8px) var(--eb-space-3, 12px);
  border: 1px solid var(--eb-border-color, #e0e3ea);
  border-radius: var(--eb-radius-control, 6px);
  background: var(--eb-surface, #fff);
}

.tpl-command code {
  font-family: var(--bd-mono, monospace);
  font-size: 12px;
  color: var(--eb-text-color-primary, #111827);
  word-break: break-all;
}

.tpl-command__copy {
  flex-shrink: 0;
  padding: 3px 10px;
  border: 1px solid var(--eb-border-color, #e0e3ea);
  border-radius: var(--eb-radius-small, 4px);
  background: var(--eb-surface, #fff);
  color: var(--eb-text-color-primary, #111827);
  font-size: 12px;
  cursor: pointer;
}

.tpl-command__copy:hover {
  border-color: var(--eb-border-hover, #c4c9d4);
}

.tpl-row__skeleton-links {
  display: flex;
  gap: var(--eb-space-2, 8px);
  font-size: 12px;
}

.tpl-row__skeleton-links a {
  color: var(--eb-color-primary, #5a5bdc);
}

summary:focus-visible,
.tpl-command__copy:focus-visible,
.tpl-action:focus-visible {
  outline: 2px solid var(--eb-color-primary-light-5, #9d9ee8);
  outline-offset: 2px;
}

@media (max-width: 640px) {
  .tpl-catalog__toolbar {
    flex-wrap: wrap;
  }

  .tpl-row {
    grid-template-columns: minmax(0, 1fr);
  }

  .tpl-row__actions {
    flex-wrap: wrap;
  }
}
</style>

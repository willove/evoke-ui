<script setup>
/**
 * BrowserFrame — 首页用的浏览器窗口壳（首屏舞台与案例画廊共用同一副壳）
 * 标题栏三段：窗口圆点 ∣ 地址 ∣ 右侧工具位（首屏挂主题控制台，案例挂外链）
 *
 * 两种内容形态：
 *   · height：内容区固定高度，超出裁掉（首屏舞台，页面像被窗口下沿切断）
 *   · viewport + crop：把一张按桌面宽度排版的整页等比缩进窗口（案例画廊）——
 *     内层按 viewport 宽度排版，再整体缩放到窗口宽度，裁到 crop 高度
 */
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const props = defineProps({
  /** 地址栏文字 */
  url: { type: String, default: '' },
  /** 地址后的补充说明（如「8 个组件拼成」） */
  note: { type: String, default: '' },
  /** 内容区固定高度（px） */
  height: { type: [Number, String], default: undefined },
  /** 缩放形态：内层页面的排版宽度（px），与 height 互斥 */
  viewport: { type: Number, default: 0 },
  /** 缩放形态：裁到的排版高度（px） */
  crop: { type: Number, default: 0 },
  /** 紧凑标题栏（缩略窗口用） */
  compact: { type: Boolean, default: false },
})

const bodyRef = ref(null)
const scale = ref(1)
let observer = null

function measure() {
  const el = bodyRef.value
  if (!el || !props.viewport) return
  scale.value = el.clientWidth / props.viewport
}

onMounted(() => {
  if (!props.viewport) return
  measure()
  if (typeof ResizeObserver !== 'undefined' && bodyRef.value) {
    observer = new ResizeObserver(measure)
    observer.observe(bodyRef.value)
  }
  window.addEventListener('resize', measure)
})

onBeforeUnmount(() => {
  observer && observer.disconnect()
  window.removeEventListener('resize', measure)
})

const bodyStyle = computed(() => {
  if (props.viewport) {
    return { '--hb-crop': props.crop + 'px', '--hb-s': String(scale.value) }
  }
  return props.height ? { height: typeof props.height === 'number' ? props.height + 'px' : props.height } : undefined
})
</script>

<template>
  <div class="hb-frame">
    <div class="hb-frame__bar" :class="{ 'is-compact': compact }">
      <span class="hb-frame__dots" aria-hidden="true"><i></i><i></i><i></i></span>
      <span class="hb-frame__addr">
        <EvIcon name="lock" :size="11" class="hb-frame__lock" />
        <span class="hb-frame__url">{{ url }}</span>
        <span v-if="note" class="hb-frame__note">{{ note }}</span>
      </span>
      <div class="hb-frame__tools">
        <slot name="tools" />
      </div>
    </div>
    <div ref="bodyRef" class="hb-frame__body" :class="{ 'is-scaled': viewport }" :style="bodyStyle">
      <div v-if="viewport" class="hb-frame__viewport" :style="{ width: viewport + 'px', height: crop + 'px' }">
        <slot />
      </div>
      <slot v-else />
    </div>
  </div>
</template>

<style scoped>
.hb-frame {
  border: 1px solid var(--ev-border-color);
  border-radius: var(--ev-radius-xl);
  background: var(--ev-bg-container);
  box-shadow: var(--ev-shadow-4);
  overflow: hidden;
}

/* ─── 标题栏 ─── */
.hb-frame__bar {
  display: flex;
  align-items: center;
  gap: var(--ev-space-4);
  min-height: 56px;
  padding: 0 var(--ev-space-4) 0 var(--ev-space-5);
  border-bottom: 1px solid var(--ev-border-color-light);
  background: var(--ev-bg-soft);
}

.hb-frame__dots {
  display: inline-flex;
  flex-shrink: 0;
  gap: 7px;
}

.hb-frame__dots i {
  width: 11px;
  height: 11px;
  border-radius: var(--ev-radius-circle);
  background: var(--ev-border-color-dark);
}

.hb-frame__addr {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
  height: 30px;
  padding: 0 12px;
  border-radius: var(--ev-radius-full);
  background: var(--ev-bg-container);
  color: var(--ev-text-secondary);
  font-size: var(--ev-font-size-sm);
  white-space: nowrap;
}

.hb-frame__lock {
  color: var(--ev-text-placeholder);
}

.hb-frame__bar.is-compact {
  min-height: 40px;
  padding-inline: var(--ev-space-4);
}

.hb-frame__bar.is-compact .hb-frame__dots {
  gap: 5px;
}

.hb-frame__bar.is-compact .hb-frame__dots i {
  width: 8px;
  height: 8px;
}

.hb-frame__note {
  margin-left: 6px;
  padding-left: 10px;
  border-left: 1px solid var(--ev-border-color);
  color: var(--ev-text-placeholder);
}

/* ─── 右侧工具位：吃掉剩余宽度，内容靠右 ─── */
.hb-frame__tools {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  flex: 1;
  min-width: 0;
}

/* ─── 内容区 ─── */
.hb-frame__body {
  position: relative;
  overflow: hidden;
  background: var(--ev-bg-page);
}

/* 缩放形态：窗口高度 = 裁切高度 × 缩放比，内层页面左上角对齐后整体缩放 */
.hb-frame__body.is-scaled {
  height: calc(var(--hb-crop) * var(--hb-s));
}

.hb-frame__viewport {
  position: absolute;
  top: 0;
  left: 0;
  transform-origin: 0 0;
  transform: scale(var(--hb-s));
}

@media (max-width: 767px) {
  .hb-frame__bar {
    flex-wrap: wrap;
    gap: var(--ev-space-2) var(--ev-space-3);
    padding: var(--ev-space-3) var(--ev-space-4);
  }

  .hb-frame__dots {
    display: none;
  }

  .hb-frame__tools {
    flex-basis: 100%;
    justify-content: flex-start;
  }
}
</style>

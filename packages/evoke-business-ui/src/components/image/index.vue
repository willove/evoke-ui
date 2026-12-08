<template>
  <div
    ref="containerRef"
    class="eb-image"
    :class="{ 'is-round': round }"
    :style="containerStyle"
  >
    <slot v-if="hasLoadError" name="error">
      <div class="eb-image__error">加载失败</div>
    </slot>
    <template v-else>
      <div v-if="showPlaceholder" class="eb-image__placeholder" :class="{ 'is-default': !slots.placeholder }">
        <slot name="placeholder">
          <span class="eb-image__placeholder-icon"><EbIcon name="image-line" size="1em" /></span>
        </slot>
      </div>
      <img
        v-if="effectiveSrc"
        ref="imgRef"
        class="eb-image__inner"
        :class="[`eb-image__inner--${fit}`, { 'is-error': false }]"
        :src="effectiveSrc"
        :alt="alt"
        :loading="lazy ? 'lazy' : undefined"
        :referrerpolicy="referrerpolicy"
        :style="previewable ? 'cursor: pointer;' : undefined"
        @load="handleLoad"
        @error="handleError"
        @click="handleClick"
      >
    </template>
    <eb-image-viewer
      v-if="previewSrcList?.length"
      v-model="showViewer"
      :url-list="previewSrcList"
      :initial-index="previewIndex"
      :hide-on-click-modal="hideOnClickModal"
      @switch="emit('switch', $event)"
      @close="emit('close')"
    />
  </div>
</template>

<script setup>
/**
 * EbImage — 图片
 * lazy 用 IntersectionObserver（生命周期内创建，Electron 安全）；preview-src-list 复用 EbImageViewer
 */
import { ref, computed, watch, useSlots, onMounted, onBeforeUnmount } from 'vue'
import EbIcon from '../icon/index.vue'
import EbImageViewer from '../image-viewer/index.vue'

const props = defineProps({
  src: { type: String, default: '' },
  alt: { type: String, default: '' },
  fit: {
    type: String,
    default: 'cover',
    validator: (v) => ['fill', 'contain', 'cover', 'none', 'scale-down'].includes(v),
  },
  width: { type: [String, Number], default: '' },
  height: { type: [String, Number], default: '' },
  /** 宽高比（如 '16 / 9' 或 1.78）：只给宽度时按它先把高度留出来，图片到达前页面不跳动 */
  aspectRatio: { type: [String, Number], default: '' },
  /** 为真时一直显示加载占位：图片地址还没就绪（接口没回）时也能先把位置占住 */
  loading: { type: Boolean, default: false },
  round: { type: Boolean, default: false },
  lazy: { type: Boolean, default: false },
  previewSrcList: { type: Array, default: () => [] },
  initialIndex: { type: Number, default: 0 },
  hideOnClickModal: { type: Boolean, default: false },
  referrerpolicy: { type: String, default: undefined },
})

const emit = defineEmits(['load', 'error', 'switch', 'close'])

const slots = useSlots()
const containerRef = ref(null)
const imgRef = ref(null)
/** 图片本身是否还在加载 */
const imageLoading = ref(true)
const hasLoadError = ref(false)
const showViewer = ref(false)
const previewIndex = ref(props.initialIndex)

/** 占位显示的两种情形：地址已经给了、图片还在路上；或者外部用 loading 明确要求先占着位置 */
const showPlaceholder = computed(() => props.loading || (Boolean(effectiveSrc.value) && imageLoading.value))

// 懒加载：进入视口才开始请求
const inViewport = ref(!props.lazy)
let observer = null

onMounted(() => {
  // 图片可能在水合之前就有了结果（缓存命中，或地址无效）：load / error 在监听挂上之前就发完了，
  // 这里补看一眼，免得占位一直盖着已经加载好的图片
  const img = imgRef.value
  if (img && img.complete && effectiveSrc.value) {
    if (img.naturalWidth > 0) imageLoading.value = false
    else if (typeof img.decode === 'function') handleError()
  }
  if (!props.lazy || inViewport.value) return
  const el = containerRef.value
  if (el && typeof IntersectionObserver !== 'undefined') {
    observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          inViewport.value = true
          observer?.disconnect()
          observer = null
        }
      },
      { threshold: 0.1 },
    )
    observer.observe(el)
  } else {
    // 无 IO 环境（老 webview）直接降级为立即加载
    inViewport.value = true
  }
})
onBeforeUnmount(() => {
  observer?.disconnect()
  observer = null
})

const effectiveSrc = computed(() => (props.lazy && !inViewport.value ? '' : props.src))

watch(
  () => props.src,
  () => {
    imageLoading.value = true
    hasLoadError.value = false
  },
)

function handleLoad(e) {
  imageLoading.value = false
  hasLoadError.value = false
  emit('load', e)
}
function handleError(e) {
  imageLoading.value = false
  hasLoadError.value = true
  emit('error', e)
}

const previewable = computed(() => props.previewSrcList?.length > 0)

function handleClick() {
  if (!previewable.value) return
  previewIndex.value = props.initialIndex
  showViewer.value = true
}

const containerStyle = computed(() => {
  const style = {
    width: typeof props.width === 'number' ? `${props.width}px` : props.width || undefined,
    height: typeof props.height === 'number' ? `${props.height}px` : props.height || undefined,
  }
  if (props.aspectRatio !== '' && props.aspectRatio != null) {
    style.aspectRatio = String(props.aspectRatio)
    // 只给了宽高比：按整行宽占位，高度由宽高比算出来
    if (!style.width && !style.height) style.width = '100%'
  }
  return style
})
</script>

<style src="./style.css"></style>

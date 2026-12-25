<template>
  <div class="eb-upload" :class="{ 'is-disabled': isDisabled }" :data-state="uploadState">
    <!-- 触发区（隐藏 input 覆盖其上：绝对定位 + opacity 0） -->
    <div
      ref="triggerRef"
      class="eb-upload__trigger"
      :class="{
        'eb-upload--text': !drag && listType !== 'picture-card',
        'eb-upload--picture-card': !drag && listType === 'picture-card',
        'is-disabled': isDisabled,
      }"
      :tabindex="isDisabled ? -1 : 0"
      role="button"
      :aria-disabled="isDisabled || undefined"
      @click="handleTriggerClick"
      @keydown.enter.prevent="handleTriggerKeydown"
      @keydown.space.prevent="handleTriggerKeydown"
      @dragover.prevent="!isDisabled && (dragActive = true)"
      @dragleave.prevent="dragActive = false"
      @drop.prevent="handleDrop"
    >
      <template v-if="drag">
        <div class="eb-upload-dragger" :class="{ 'is-dragover': dragActive }" :data-state="dragActive ? 'dragging' : 'default'">
          <slot name="trigger">
            <eb-icon name="upload-filled" :size="40" />
            <div class="eb-upload__text">将文件拖到此处，或<em>点击上传</em></div>
          </slot>
        </div>
      </template>
      <template v-else>
        <slot name="trigger">
          <eb-icon v-if="listType === 'picture-card'" name="plus" :size="16" color="var(--eb-text-color-secondary)" />
          <template v-else>选择文件</template>
        </slot>
      </template>
      <input
        ref="inputRef"
        type="file"
        class="eb-upload__input"
        :name="name"
        :multiple="multiple"
        :accept="accept"
        tabindex="-1"
        :disabled="isDisabled || undefined"
        @change="handleInputChange"
      >
    </div>

    <!-- 文件列表 -->
    <ul v-if="showFileList && fileList.length" class="eb-upload-list" :class="`eb-upload-list--${listType}`">
      <li
        v-for="file in fileList"
        :key="file.uid"
        class="eb-upload-list__item"
        :class="[`is-${file.status}`, listType === 'picture-card' ? 'eb-upload-list__item--card' : '']"
        :data-state="file.status === 'fail' ? 'error' : file.status"
      >
        <div class="eb-upload-list__item-info">
          <eb-icon :name="file.status === 'success' ? 'document-checked' : 'document'" :size="14" />
          <a
            class="eb-upload-list__item-name"
            href="#"
            @click.prevent="emit('preview', file)"
          >{{ file.name }}</a>
          <span v-if="file.status === 'uploading'" class="eb-upload-list__item-status">{{ file.percentage ?? 0 }}%</span>
          <span v-else-if="file.status === 'fail' && file.error?.message" class="eb-upload-list__item-status is-error">{{ file.error.message }}</span>
          <button
            type="button"
            class="eb-upload-list__item-close"
            aria-label="移除文件"
            :title="`移除 ${file.name}`"
            @click="handleRemove(file)"
          >
            <eb-icon name="close" :size="12" />
          </button>
        </div>
        <div
          v-if="file.status === 'uploading'"
          class="eb-upload-list__item-progress"
          role="progressbar"
          :aria-label="file.name"
          aria-valuemin="0"
          aria-valuemax="100"
          :aria-valuenow="file.percentage ?? 0"
        >
          <div class="eb-upload-list__item-progress-inner" :style="{ width: `${file.percentage ?? 0}%` }" />
        </div>
      </li>
    </ul>
  </div>
</template>

<script setup>
/**
 * EbUpload — 文件上传
 * 隐藏 input 绝对定位 opacity:0 覆盖触发区；XHR 直传 action（FormData: name 字段）；
 * limit 超限发 exceed；autoUpload=false 时用 expose.submit 手动提交
 */
import { ref, computed, toRef, reactive, onBeforeUnmount } from 'vue'
import EbIcon from '../icon/index.vue'
import { useFormItem } from '../../composables/useFormItem'

const props = defineProps({
  action: { type: String, default: '' },
  headers: { type: Object, default: () => ({}) },
  data: { type: Object, default: () => ({}) },
  name: { type: String, default: 'file' },
  multiple: { type: Boolean, default: false },
  limit: { type: Number, default: undefined },
  disabled: { type: Boolean, default: false },
  drag: { type: Boolean, default: false },
  autoUpload: { type: Boolean, default: true },
  listType: {
    type: String,
    default: 'text',
    validator: (v) => ['text', 'picture', 'picture-card'].includes(v),
  },
  showFileList: { type: Boolean, default: true },
  accept: { type: String, default: '' },
  fileList: { type: Array, default: undefined },
  beforeUpload: { type: Function, default: undefined },
  /**
   * 自定义上传：({ action, file, filename, data, headers, withCredentials,
   * onProgress, onSuccess, onError }) => { abort } | Promise
   * 返回 Promise 时按 resolve/reject 收口；返回对象则保存其 abort 供实例 abort() 调用。
   */
  httpRequest: { type: Function, default: undefined },
  /** 默认 XHR 是否携带 cookie */
  withCredentials: { type: Boolean, default: false },
})

const emit = defineEmits([
  'update:fileList',
  'change',
  'remove',
  'success',
  'error',
  'progress',
  'exceed',
  'preview',
])

const { disabled: formDisabled } = useFormItem({ disabled: toRef(props, 'disabled') })
const isDisabled = computed(() => formDisabled.value || props.disabled)

const inputRef = ref(null)
const triggerRef = ref(null)
const dragActive = ref(false)
const uploadState = computed(() => {
  if (isDisabled.value) return 'disabled'
  if (dragActive.value) return 'dragging'
  return 'default'
})

let uidSeed = 0
let unmounted = false

// 内部维护列表；受控 fileList prop 优先
const innerFiles = ref(props.fileList ? [...props.fileList] : [])
const fileList = computed(() => props.fileList ?? innerFiles.value)

function nextUid() {
  let id = ++uidSeed
  while (fileList.value.some((f) => f?.uid === id)) id = ++uidSeed
  return id
}

function syncFileList(next) {
  innerFiles.value = next
  emit('update:fileList', next)
}

function handleClick() {
  if (isDisabled.value) return
  inputRef.value?.click()
}

function handleTriggerClick(e) {
  // 程序化 input.click() 派发的合成 click 会冒泡回触发区，忽略它避免重复打开文件选择器
  if (e.target === inputRef.value) return
  handleClick()
}

function handleTriggerKeydown(e) {
  if (e.target !== e.currentTarget || e.isComposing) return
  handleClick()
}

function handleDrop(e) {
  dragActive.value = false
  if (isDisabled.value) return
  if (props.drag) {
    handleFiles(e.dataTransfer?.files)
  }
}

function handleInputChange(e) {
  handleFiles(e.target.files)
  // 允许重复选择同一文件
  e.target.value = ''
}

function handleFiles(rawFiles) {
  if (isDisabled.value || !rawFiles?.length) return
  const files = Array.from(rawFiles)
  if (props.limit !== undefined && fileList.value.length + files.length > props.limit) {
    emit('exceed', files, fileList.value)
    return
  }
  // 批量累积后再同步，避免受控 fileList 尚未回写时循环内互相覆盖只剩最后一个文件
  const next = [...fileList.value]
  const added = []
  for (const raw of files) {
    // reactive：上传过程直接改 status / percentage，列表要跟着重渲染
    const file = reactive({
      uid: nextUid(),
      name: raw.name,
      size: raw.size,
      status: 'ready',
      percentage: 0,
      raw,
    })
    next.push(file)
    added.push(file)
  }
  syncFileList(next)
  for (const file of added) {
    emitChange(file, next)
    if (props.autoUpload) uploadFile(file)
  }
}

function isFileRemoved(file) {
  return file._removed || unmounted
}

function reportProgress(file, percent, event) {
  if (isFileRemoved(file)) return
  const value = Math.max(0, Math.min(100, Math.round(Number(percent) || 0)))
  file.percentage = value
  emit('progress', value, file, fileList.value, event)
}

function finishSuccess(file, response) {
  file.status = 'success'
  file.response = response
  file.percentage = 100
  file._xhr = null
  file._request = null
  emit('success', response, file, fileList.value)
  emitChange(file, fileList.value)
}

function finishError(file, error) {
  file.status = 'fail'
  file.error = error
  file._xhr = null
  file._request = null
  emit('error', error, file, fileList.value)
  emitChange(file, fileList.value)
}

async function uploadFile(file) {
  if (props.beforeUpload) {
    let result
    try {
      result = await props.beforeUpload(file.raw)
    } catch {
      result = false
    }
    if (isFileRemoved(file)) return
    if (result === false) {
      // beforeUpload 拒绝时撤回乐观加入的文件，避免留下永远 ready 的幽灵项
      syncFileList(fileList.value.filter((f) => f.uid !== file.uid))
      return
    }
    if (typeof Blob !== 'undefined' && result instanceof Blob) {
      file.raw = result
      file.name = result.name || file.name
      file.size = result.size
    }
  }
  if (isFileRemoved(file)) return
  file.status = 'uploading'
  file.percentage = 0
  emitChange(file, fileList.value)

  let settled = false
  const onSuccess = (response) => {
    if (settled || isFileRemoved(file)) return
    settled = true
    finishSuccess(file, response)
  }
  const onError = (error) => {
    if (settled || isFileRemoved(file)) return
    settled = true
    finishError(file, error)
  }
  const onProgress = (percent, event) => {
    if (!settled && !isFileRemoved(file)) reportProgress(file, percent, event)
  }

  // 自定义上传：OSS 直传 / 签名 URL / 分片等场景走这里
  if (props.httpRequest) {
    try {
      const result = props.httpRequest({
        action: props.action,
        file: file.raw,
        filename: props.name,
        data: { ...(props.data ?? {}) },
        headers: { ...(props.headers ?? {}) },
        withCredentials: props.withCredentials,
        onProgress,
        onSuccess,
        onError,
      })
      if (result && typeof result.then === 'function') {
        result.then(onSuccess).catch(onError)
      } else if (result && typeof result === 'object') {
        file._request = result
      }
    } catch (error) {
      onError(error)
    }
    return
  }

  if (!props.action) {
    onError(new Error('upload action is required'))
    return
  }

  const xhr = new XMLHttpRequest()
  const formData = new FormData()
  formData.append(props.name, file.raw)
  for (const [k, v] of Object.entries(props.data ?? {})) {
    formData.append(k, v)
  }

  if (xhr.upload) {
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress((e.loaded / e.total) * 100, e)
    }
  }
  xhr.onload = () => {
    if (xhr.status >= 200 && xhr.status < 300) {
      onSuccess(xhr.response)
    } else {
      onError(new Error(`HTTP ${xhr.status}`))
    }
  }
  xhr.onerror = () => onError(new Error('network error'))
  xhr.onabort = () => onError(new Error('aborted'))
  xhr.open('POST', props.action, true)
  xhr.withCredentials = props.withCredentials
  for (const [k, v] of Object.entries(props.headers ?? {})) {
    xhr.setRequestHeader(k, v)
  }
  xhr.send(formData)
  file._xhr = xhr
}

onBeforeUnmount(() => {
  unmounted = true
  for (const f of innerFiles.value) {
    if (f?._xhr) f._xhr.abort()
    if (f?._request?.abort) f._request.abort()
  }
})

function emitChange(file, list) {
  emit('change', file, list)
}

function handleRemove(file) {
  file._removed = true
  abort(file)
  const next = fileList.value.filter((f) => f.uid !== file.uid)
  syncFileList(next)
  emit('remove', file, next)
}

// ─── 实例方法 ───
function submit() {
  for (const f of fileList.value) {
    if (f.status === 'ready') uploadFile(f)
  }
}
function clearFiles() {
  syncFileList([])
}
function abort(file) {
  if (file?._xhr) file._xhr.abort()
  if (file?._request?.abort) file._request.abort()
}

defineExpose({ submit, clearFiles, abort, handleRemove })
</script>

<style src="./style.css"></style>

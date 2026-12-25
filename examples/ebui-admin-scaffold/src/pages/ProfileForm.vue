<!--
  骨架 · 资料与偏好设置页（settings-form）
  主任务：查看当前资料 → 修改字段 → 离开前保存或放弃（未保存拦截离开）→ 吸底保存条得到保存结果。
  用法：由 evoke scaffold 从计划生成；只替换标 @fill 的字段、校验规则与保存请求。
  不要：字段一多就平铺一屏；未保存离开不提示；输入框与下拉框宽窄不一；用原生 input/select。
-->
<template>
  <!-- recipe: settings-form -->
  <div class="st-page" :aria-busy="viewState === 'loading'">
    <eb-page-header :title="t('profile.pageTitle')" :subtitle="t('profile.subtitleShort')" show-back :back-text="t('profile.back')" @back="requestBack" />

    <p v-if="backNotice" class="st-notice" role="status">{{ backNotice }}</p>

    <div v-if="viewState === 'default' || viewState === 'dirty'" class="st-content">
      <eb-section-card :title="t('profile.basicGroup')">
        <eb-form ref="profileFormRef" :model="profile" :rules="rules" label-width="96px" class="st-form">
          <eb-form-item :label="t('profile.name')" prop="name">
            <eb-input v-model="profile.name" :placeholder="t('profile.namePlaceholder')" :maxlength="20" />
          </eb-form-item>
          <eb-form-item :label="t('profile.email')" prop="email">
            <eb-input v-model="profile.email" :placeholder="t('profile.emailPlaceholder')" />
          </eb-form-item>
          <eb-form-item :label="t('profile.dept')" prop="dept">
            <eb-select v-model="profile.dept" :placeholder="t('profile.deptPlaceholder')" class="st-select">
              <eb-option :label="t('profile.deptSales')" value="sales" />
              <eb-option :label="t('profile.deptDelivery')" value="delivery" />
              <eb-option :label="t('profile.deptProduct')" value="product" />
              <eb-option :label="t('profile.deptOps')" value="ops" />
            </eb-select>
          </eb-form-item>
          <eb-form-item :label="t('profile.bio')" prop="bio">
            <eb-textarea v-model="profile.bio" :rows="3" :placeholder="t('profile.bioPlaceholder')" :maxlength="120" show-word-limit />
          </eb-form-item>
        </eb-form>
      </eb-section-card>

      <eb-section-card :title="t('profile.prefGroup')">
        <div class="st-pref">
          <div class="st-pref__row">
            <div class="st-pref__text">
              <span class="st-pref__title">{{ t('profile.approvalTitle') }}</span>
              <span class="st-pref__desc">{{ t('profile.approvalDesc') }}</span>
            </div>
            <eb-switch v-model="preferences.approval" :aria-label="t('profile.approvalTitle')" />
          </div>
          <div class="st-pref__row">
            <div class="st-pref__text">
              <span class="st-pref__title">{{ t('profile.weeklyTitle') }}</span>
              <span class="st-pref__desc">{{ t('profile.weeklyDesc') }}</span>
            </div>
            <eb-switch v-model="preferences.weekly" :aria-label="t('profile.weeklyTitle')" />
          </div>
        </div>
      </eb-section-card>

      <!-- 吸底保存条：sticky 底部定位 + 表面色 + 上边框 + 柔和投影 -->
      <div class="st-actions">
        <div class="st-actions__meta">
          <span v-if="dirty" class="st-actions__tip">{{ t('profile.unsavedTip') }}</span>
          <span v-else class="st-actions__saved">{{ t('profile.allSaved') }}</span>
          <span class="st-actions__privacy">{{ t('profile.privacyNote') }}</span>
        </div>
        <eb-button :disabled="!dirty || saving" @click="reset">{{ t('profile.discard') }}</eb-button>
        <eb-button type="primary" :loading="saving" :disabled="!dirty || saving" data-testid="profile-save-btn" @click="save">{{ t('profile.saveBtn') }}</eb-button>
      </div>
    </div>

    <!-- 非默认状态：PageHeader 下简洁无标题面板，不重复「个人设置」卡头 -->
    <eb-section-card v-else-if="viewState === 'loading'">
      <p class="st-state" role="status">{{ t('profile.loadingText') }}</p>
    </eb-section-card>

    <eb-section-card v-else-if="viewState === 'error'">
      <eb-empty-state icon="warning" :title="t('profile.errorTitle')" :description="t('profile.errorDesc')">
        <template #actions><eb-button type="primary" data-testid="profile-retry-btn" @click="load">{{ t('profile.retry') }}</eb-button></template>
      </eb-empty-state>
    </eb-section-card>

    <eb-section-card v-else>
      <eb-empty-state icon="user" :title="t('profile.pageTitle')" :description="t('profile.desc')">
        <template #actions><eb-button @click="leaveDirectly">{{ t('profile.back') }}</eb-button></template>
      </eb-empty-state>
    </eb-section-card>

    <!-- 未保存离开拦截确认 -->
    <eb-dialog v-model="leaveDialogVisible" :title="t('profile.leaveTitle')" width="440px">
      <p class="st-leave__text">{{ t('profile.leaveText') }}</p>
      <template #footer>
        <eb-button @click="stayOnPage">{{ t('profile.stayBtn') }}</eb-button>
        <eb-button type="primary" data-testid="profile-discard-leave-btn" @click="discardAndLeave">{{ t('profile.leaveBtn') }}</eb-button>
      </template>
    </eb-dialog>
  </div>
</template>

<script setup>
/**
 * 资料与偏好设置页骨架。
 * 表单值与最近保存快照分开保存：dirty 只比较差异，保存成功才刷新快照；离开（页头返回/关闭页面）在 dirty 时真实拦截。
 */
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { onBeforeRouteLeave, useRoute, useRouter } from 'vue-router'
import { useSettings } from '../settings'

const PROFILE_KEY = 'ebui-admin-scaffold-profile'
const VIEW_STATES = ['default', 'loading', 'error', 'empty', 'dirty']
const DEFAULT_PREFERENCES = { approval: true, weekly: false }

const props = defineProps({
  state: { type: String, default: 'default' },
})
const emit = defineEmits(['back', 'saved', 'retry'])

const route = useRoute()
const router = useRouter()
const { t, notify } = useSettings()

const initialViewState = String(route.query.state || props.state || 'default')
const viewState = ref(VIEW_STATES.includes(initialViewState) ? initialViewState : 'default')
const profileFormRef = ref(null)
const saving = ref(false)
const leaveDialogVisible = ref(false)
const backNotice = ref('')
const allowLeave = ref(false)
const pendingDestination = ref('')

// @fill 当前登录账号资料：初始化与回退时读取一次默认值，语言切换不重置未保存输入
function defaultProfile() {
  return {
    name: '林知远',
    email: 'alex.lin@example.com',
    dept: 'product',
    bio: t('profile.bioDefault'),
  }
}

function readSaved() {
  try {
    const raw = JSON.parse(localStorage.getItem(PROFILE_KEY) || 'null')
    if (raw && typeof raw === 'object') {
      if (raw.profile && typeof raw.profile === 'object') {
        return {
          profile: { ...defaultProfile(), ...raw.profile },
          preferences: { ...DEFAULT_PREFERENCES, ...(raw.preferences || {}) },
        }
      }
      // 兼容旧版扁平结构（仅 profile 字段）
      if (raw.name || raw.email) {
        const { name, email, dept, bio } = raw
        return {
          profile: { ...defaultProfile(), ...(name !== undefined ? { name } : {}), ...(email !== undefined ? { email } : {}), ...(dept !== undefined ? { dept } : {}), ...(bio !== undefined ? { bio } : {}) },
          preferences: { ...DEFAULT_PREFERENCES },
        }
      }
    }
  } catch {
    /* 本地数据损坏或隐私模式下回落默认资料 */
  }
  return { profile: defaultProfile(), preferences: { ...DEFAULT_PREFERENCES } }
}

const initialSaved = readSaved()
const profile = reactive({ ...initialSaved.profile })
const preferences = reactive({
  ...initialSaved.preferences,
  weekly: viewState.value === 'dirty' ? !initialSaved.preferences.weekly : initialSaved.preferences.weekly,
})
const buildSnapshot = (p, pref) => JSON.stringify({ profile: { ...p }, preferences: { ...pref } })
const snapshot = ref(buildSnapshot(initialSaved.profile, initialSaved.preferences))

const rules = computed(() => ({
  name: [{ required: true, message: t('profile.nameRequired'), trigger: 'blur' }],
  email: [
    { required: true, message: t('profile.emailRequired'), trigger: 'blur' },
    { type: 'email', message: t('profile.emailInvalid'), trigger: 'blur' },
  ],
  dept: [{ required: true, message: t('profile.deptPlaceholder'), trigger: 'change' }],
}))

const currentSnapshot = computed(() => buildSnapshot(profile, preferences))
const dirty = computed(() => currentSnapshot.value !== snapshot.value)

watch(() => props.state, (val) => {
  viewState.value = val
  if (val === 'dirty' && !dirty.value) {
    const last = JSON.parse(snapshot.value)
    preferences.weekly = !last.preferences.weekly
  } else if (val !== 'dirty') {
    reset()
  }
})

/** 放弃修改：回到上次保存的快照并清除遗留校验提示 */
function reset() {
  const last = JSON.parse(snapshot.value)
  Object.assign(profile, last.profile)
  Object.assign(preferences, last.preferences)
  profileFormRef.value?.clearValidate?.()
}

/** @fill 真实保存到 localStorage；校验通过后才刷新 snapshot 并 emit('saved') */
async function save() {
  try {
    const valid = await profileFormRef.value?.validate?.()
    if (valid === false) return
  } catch {
    return
  }
  saving.value = true
  try {
    await new Promise((resolve) => setTimeout(resolve, 200))
    try {
      localStorage.setItem(PROFILE_KEY, JSON.stringify({ profile: { ...profile }, preferences: { ...preferences } }))
    } catch {
      /* 隐私模式下仍保留会话内更新 */
    }
    snapshot.value = currentSnapshot.value
    emit('saved', { ...profile })
    notify({ type: 'success', title: t('form.saved') })
  } finally {
    saving.value = false
  }
}

function doBack() {
  emit('back')
  allowLeave.value = true
  router.push('/dashboard')
}

function requestBack() {
  if (dirty.value) leaveDialogVisible.value = true
  else leaveDirectly()
}

function leaveDirectly() {
  viewState.value = 'default'
  doBack()
}

function stayOnPage() {
  pendingDestination.value = ''
  leaveDialogVisible.value = false
}

function discardAndLeave() {
  const target = pendingDestination.value || '/dashboard'
  pendingDestination.value = ''
  reset()
  allowLeave.value = true
  leaveDialogVisible.value = false
  emit('back')
  router.push(target)
}

// 路由级未保存离开拦截：覆盖侧栏菜单、顶部多标签切换等 SPA 跳转；取消当前导航待确认后再跳目标
onBeforeRouteLeave((to) => {
  if (!dirty.value || allowLeave.value) return true
  pendingDestination.value = to.fullPath
  leaveDialogVisible.value = true
  return false
})

function onBeforeUnload(event) {
  if (!dirty.value) return
  event.preventDefault()
  event.returnValue = ''
}

onMounted(() => {
  if (typeof window !== 'undefined') window.addEventListener('beforeunload', onBeforeUnload)
})
onBeforeUnmount(() => {
  if (typeof window !== 'undefined') window.removeEventListener('beforeunload', onBeforeUnload)
})

/** @fill 重新读取本地已保存资料；emit retry 同时恢复 default，外层不监听也有效 */
async function load() {
  emit('retry')
  viewState.value = 'loading'
  await new Promise((resolve) => setTimeout(resolve, 200))
  const savedData = readSaved()
  Object.assign(profile, savedData.profile)
  Object.assign(preferences, savedData.preferences)
  snapshot.value = buildSnapshot(profile, preferences)
  viewState.value = 'default'
}
</script>

<style scoped>
.st-page {
  display: flex;
  flex-direction: column;
  gap: var(--eb-space-4);
}
.st-content {
  display: flex;
  flex-direction: column;
  gap: var(--eb-space-4);
  max-width: 57.5rem;
}
.st-notice {
  margin: 0;
  color: var(--eb-text-muted);
  font-size: var(--eb-font-small);
}
.st-form {
  display: flex;
  flex-direction: column;
  max-width: 40rem;
}
.st-select {
  width: 100%;
}
.st-pref {
  display: flex;
  flex-direction: column;
  gap: var(--eb-space-4);
}
.st-pref__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--eb-space-4);
}
.st-pref__text {
  display: flex;
  flex-direction: column;
  gap: var(--eb-space-1);
  min-width: 0;
}
.st-pref__title {
  color: var(--eb-text);
  font-size: var(--eb-font-body);
  font-weight: var(--eb-font-weight-medium);
}
.st-pref__desc {
  color: var(--eb-text-secondary);
  font-size: var(--eb-font-small);
}
.st-actions {
  position: sticky;
  bottom: 0;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--eb-space-2);
  max-width: 57.5rem;
  padding: var(--eb-space-3) var(--eb-space-5);
  background: var(--eb-surface);
  border-radius: var(--eb-radius-panel);
  box-shadow: var(--eb-shadow-panel);
}
.st-actions__meta {
  display: flex;
  flex-direction: column;
  gap: var(--eb-space-1);
  margin-right: auto;
  min-width: 0;
}
.st-actions__tip {
  color: var(--eb-text);
  font-size: var(--eb-font-small);
}
.st-actions__saved {
  color: var(--eb-text-muted);
  font-size: var(--eb-font-small);
}
.st-actions__privacy {
  color: var(--eb-text-muted);
  font-size: var(--eb-font-micro);
}
.st-state {
  margin: 0;
  color: var(--eb-text-secondary);
  font-size: var(--eb-font-body);
}
.st-leave__text {
  margin: 0;
  color: var(--eb-text-secondary);
  font-size: var(--eb-font-body);
}
</style>

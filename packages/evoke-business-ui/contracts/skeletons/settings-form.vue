<!--
  骨架 · 资料与偏好设置页（settings-form）
  主任务：查看当前资料 → 修改字段 → 离开前保存或放弃（未保存拦截离开）→ 吸底保存条得到保存结果。
  用法：由 evoke scaffold 从计划生成；只替换标 @fill 的字段、校验规则与保存请求。
  不要：字段一多就平铺一屏；未保存离开不提示；输入框与下拉框宽窄不一；用原生 input/select。
-->
<template>
  <!-- recipe: settings-form -->
  <div class="st-page" :aria-busy="viewState === 'loading'">
    <eb-page-header title="个人设置" subtitle="账号资料与通知偏好" show-back back-text="返回" @back="requestBack" />

    <p v-if="backNotice" class="st-notice" role="status">{{ backNotice }}</p>

    <div v-if="viewState === 'default' || viewState === 'dirty'" class="st-content">
      <eb-section-card title="基本资料">
        <eb-form ref="profileFormRef" :model="profile" :rules="rules" label-width="96px" class="st-form">
          <eb-form-item label="姓名" prop="name">
            <eb-input v-model="profile.name" placeholder="请输入姓名" :maxlength="20" />
          </eb-form-item>
          <eb-form-item label="工作邮箱" prop="email">
            <eb-input v-model="profile.email" placeholder="name@company.com" />
          </eb-form-item>
          <eb-form-item label="所属部门" prop="dept">
            <eb-select v-model="profile.dept" placeholder="请选择部门" class="st-select">
              <eb-option label="销售部" value="sales" />
              <eb-option label="交付部" value="delivery" />
              <eb-option label="产品部" value="product" />
            </eb-select>
          </eb-form-item>
          <eb-form-item label="个人简介" prop="bio">
            <eb-textarea v-model="profile.bio" :rows="3" placeholder="一句话介绍你的职责（选填）" :maxlength="120" show-word-limit />
          </eb-form-item>
        </eb-form>
      </eb-section-card>

      <eb-section-card title="通知偏好">
        <div class="st-pref">
          <div class="st-pref__row">
            <div class="st-pref__text">
              <span class="st-pref__title">审批与待办提醒</span>
              <span class="st-pref__desc">有待你审批的订单时，通过站内消息提醒。</span>
            </div>
            <eb-switch v-model="preferences.approval" aria-label="审批与待办提醒" />
          </div>
          <div class="st-pref__row">
            <div class="st-pref__text">
              <span class="st-pref__title">周报邮件</span>
              <span class="st-pref__desc">每周一早上收到上周经营摘要邮件。</span>
            </div>
            <eb-switch v-model="preferences.weekly" aria-label="周报邮件" />
          </div>
        </div>
      </eb-section-card>

      <!-- 吸底保存条：sticky 底部定位 + 表面色 + 上边框 + 柔和投影 -->
      <div class="st-actions">
        <span v-if="dirty" class="st-actions__tip">有未保存的修改</span>
        <span v-else class="st-actions__saved">全部修改已保存</span>
        <eb-button :disabled="!dirty || saving" @click="reset">放弃修改</eb-button>
        <eb-button type="primary" :loading="saving" :disabled="!dirty || saving" @click="save">保存设置</eb-button>
      </div>
    </div>

    <!-- 非默认状态：PageHeader 下简洁无标题面板，不重复「个人设置」卡头 -->
    <eb-section-card v-else-if="viewState === 'loading'">
      <p class="st-state" role="status">正在加载账号资料…</p>
    </eb-section-card>

    <eb-section-card v-else-if="viewState === 'error'">
      <eb-empty-state icon="warning" title="账号资料加载失败" description="请检查网络后重试，修改前不会覆盖已有资料。">
        <template #actions><eb-button type="primary" @click="load">重新加载</eb-button></template>
      </eb-empty-state>
    </eb-section-card>

    <eb-section-card v-else>
      <eb-empty-state icon="user" title="尚未开通账号资料" description="请联系管理员完成账号初始化后再设置资料。">
        <template #actions><eb-button @click="leaveDirectly">返回工作台</eb-button></template>
      </eb-empty-state>
    </eb-section-card>

    <!-- 未保存离开拦截确认 -->
    <eb-dialog v-model="leaveDialogVisible" title="放弃未保存的修改？" width="440px">
      <p class="st-leave__text">你尚未保存资料或通知偏好的修改，离开后这些修改将丢失。</p>
      <template #footer>
        <eb-button @click="leaveDialogVisible = false">继续编辑</eb-button>
        <eb-button type="primary" @click="discardAndLeave">放弃修改并离开</eb-button>
      </template>
    </eb-dialog>
  </div>
</template>

<script setup>
/**
 * 资料与偏好设置页骨架。
 * 表单值与最近保存快照分开保存：dirty 只比较差异，保存成功才刷新快照；离开（页头返回/关闭页面）在 dirty 时真实拦截。
 */
import { computed, getCurrentInstance, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'

const props = defineProps({
  state: { type: String, default: 'default' },
})
const emit = defineEmits(['back', 'saved', 'retry'])
const instance = getCurrentInstance()

const viewState = ref(props.state)
const profileFormRef = ref(null)
const saving = ref(false)
const leaveDialogVisible = ref(false)
const backNotice = ref('')

// @fill 换成当前登录账号资料
const DEFAULT_PROFILE = { name: '周航', email: 'zhouhang@example.com', dept: 'delivery', bio: '负责华南区域交付与客户成功。' }
const profile = reactive({ ...DEFAULT_PROFILE })
const preferences = reactive({ approval: true, weekly: props.state === 'dirty' })
const buildSnapshot = (p, pref) => JSON.stringify({ profile: { ...p }, preferences: { ...pref } })
const snapshot = ref(buildSnapshot(DEFAULT_PROFILE, { approval: true, weekly: false }))

const rules = {
  name: [{ required: true, message: '请输入姓名', trigger: 'blur' }],
  email: [
    { required: true, message: '请输入工作邮箱', trigger: 'blur' },
    { type: 'email', message: '邮箱格式不正确', trigger: 'blur' },
  ],
  dept: [{ required: true, message: '请选择所属部门', trigger: 'change' }],
}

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

/** @fill 换成真实保存请求；校验通过后才刷新 snapshot 并 emit('saved') */
async function save() {
  try {
    const valid = await profileFormRef.value?.validate?.()
    if (valid === false) return
  } catch {
    return
  }
  saving.value = true
  try {
    await Promise.resolve()
    snapshot.value = currentSnapshot.value
    emit('saved', { ...profile })
  } finally {
    saving.value = false
  }
}

function doBack() {
  emit('back')
  if (!instance?.vnode.props?.onBack) {
    backNotice.value = '已记录返回请求；接入应用路由后由路由接管跳转'
  }
}

function requestBack() {
  if (dirty.value) leaveDialogVisible.value = true
  else doBack()
}

function leaveDirectly() {
  viewState.value = 'default'
  doBack()
}

function discardAndLeave() {
  reset()
  leaveDialogVisible.value = false
  doBack()
}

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

/** @fill 换成加载账号资料请求；emit retry 同时本地恢复 default，外层不监听也有效 */
async function load() {
  emit('retry')
  await Promise.resolve()
  reset()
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
.st-actions__tip {
  margin-right: auto;
  color: var(--eb-text);
  font-size: var(--eb-font-small);
}
.st-actions__saved {
  margin-right: auto;
  color: var(--eb-text-muted);
  font-size: var(--eb-font-small);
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

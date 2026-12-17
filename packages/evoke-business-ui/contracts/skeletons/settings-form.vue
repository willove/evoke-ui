<!--
  骨架 · 资料与偏好设置页（settings-form）
  主任务：查看当前资料 → 修改字段 → 离开前保存或放弃 → 得到保存结果。
  用法：由 evoke scaffold 从计划生成；只替换标 @fill 的字段、校验规则与保存请求。
  不要：字段一多就平铺一屏（分组或折叠高级项）；未保存离开不提示；用原生 input/select。
-->
<template>
  <!-- recipe: settings-form -->
  <div class="st-page" :aria-busy="state === 'loading'">
    <eb-page-header title="个人设置" subtitle="账号资料与通知偏好" />

    <template v-if="state === 'default' || state === 'dirty'">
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

      <div class="st-actions">
        <span v-if="dirty" class="st-actions__tip">有未保存的修改</span>
        <eb-button :disabled="!dirty || saving" @click="reset">放弃修改</eb-button>
        <eb-button type="primary" :loading="saving" :disabled="!dirty" @click="save">保存设置</eb-button>
      </div>
    </template>

    <eb-section-card v-else-if="state === 'loading'" title="个人设置">
      <p class="st-state" role="status">正在加载账号资料…</p>
    </eb-section-card>

    <eb-section-card v-else-if="state === 'error'" title="个人设置">
      <eb-empty-state icon="warning" title="账号资料加载失败" description="请检查网络后重试，修改前不会覆盖已有资料。">
        <template #actions><eb-button type="primary" @click="load">重新加载</eb-button></template>
      </eb-empty-state>
    </eb-section-card>

    <eb-section-card v-else title="个人设置">
      <eb-empty-state icon="user" title="尚未开通账号资料" description="请联系管理员完成账号初始化后再设置资料。">
        <template #actions><eb-button @click="emit('back')">返回工作台</eb-button></template>
      </eb-empty-state>
    </eb-section-card>
  </div>
</template>

<script setup>
/**
 * 资料与偏好设置页骨架。
 * 表单值与初始快照分开保存：dirty 只比较是否有改动，保存成功后才刷新快照。
 */
import { computed, reactive, ref } from 'vue'

const props = defineProps({
  state: { type: String, default: 'default' },
})
const emit = defineEmits(['back', 'saved', 'retry'])

const profileFormRef = ref(null)
const saving = ref(false)

// @fill 换成当前登录账号资料
const profile = reactive({ name: '周航', email: 'zhouhang@example.com', dept: 'delivery', bio: '负责华南区域交付与客户成功。' })
// state="dirty" 用「已有一项改动未保存」开局，方便演示与验收未保存提示；默认态与快照一致
const preferences = reactive({ approval: true, weekly: props.state === 'dirty' })
const snapshot = ref(JSON.stringify({ profile, preferences: { approval: true, weekly: false } }))

const rules = {
  name: [{ required: true, message: '请输入姓名', trigger: 'blur' }],
  email: [
    { required: true, message: '请输入工作邮箱', trigger: 'blur' },
    { type: 'email', message: '邮箱格式不正确', trigger: 'blur' },
  ],
  dept: [{ required: true, message: '请选择所属部门', trigger: 'change' }],
}

// 当前值与最近一次保存的快照比较，有差异即提示未保存（字段少时简单序列化足够）
const currentSnapshot = computed(() => JSON.stringify({ profile, preferences }))
const dirty = computed(() => currentSnapshot.value !== snapshot.value)

/** 放弃修改：回到上次保存的快照 */
function reset() {
  const last = JSON.parse(snapshot.value)
  Object.assign(profile, last.profile)
  Object.assign(preferences, last.preferences)
}

/** @fill 换成真实保存请求；成功后再刷新 snapshot 并 emit('saved') */
async function save() {
  try {
    await profileFormRef.value?.validate?.()
  } catch {
    return
  }
  saving.value = true
  try {
    await Promise.resolve()
    snapshot.value = currentSnapshot.value
    emit('saved')
  } finally {
    saving.value = false
  }
}

/** @fill 换成加载账号资料的请求；三态由请求结果决定。重试交给外层监听 retry */
function load() {
  emit('retry')
}
void load
</script>

<style scoped>
.st-page {
  display: flex;
  flex-direction: column;
  gap: var(--eb-space-4);
}
.st-form {
  display: flex;
  flex-direction: column;
  gap: var(--eb-space-4);
}
.st-select {
  width: 240px;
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
  font-weight: 500;
}
.st-pref__desc {
  color: var(--eb-text-secondary);
  font-size: var(--eb-font-small);
}
.st-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--eb-space-2);
}
.st-actions__tip {
  margin-right: auto;
  color: var(--eb-warning);
  font-size: var(--eb-font-small);
}
.st-state {
  margin: 0;
  padding: var(--eb-space-5) 0;
  color: var(--eb-text-secondary);
  font-size: var(--eb-font-small);
}
</style>

<!--
  骨架 · 分步创建表单（step-form）
  主任务：把一个复杂创建任务拆成 2–4 步 → 每步只填一组字段 → 汇总确认 → 提交后看结果与凭证。
  用法：由 evoke scaffold 从计划生成；只替换标 @fill 的字段、校验规则、提交逻辑与文案。
  不要：把十几个字段平铺在一屏；跳过确认步骤直接提交；用原生 input/select 绕过组件校验。
-->
<template>
  <!-- recipe: step-form -->
  <div class="sf-page" :aria-busy="state === 'loading'">
    <eb-page-header title="新建应用" subtitle="开放平台 · 应用接入" @back="emit('back')">
      <template #actions>
        <eb-button @click="emit('back')">
          <eb-icon name="arrow-left" :size="14" />返回列表
        </eb-button>
      </template>
    </eb-page-header>

    <eb-section-card v-if="(state === 'default' || state === 'submitted') && !submitted" title="应用信息">
      <eb-steps :active="stepIndex" align-center class="sf-steps">
        <eb-step title="基本资料" description="应用名称与类型" />
        <eb-step title="能力与安全" description="开通能力与接口约束" />
        <eb-step title="确认提交" description="核对信息并提交" />
      </eb-steps>

      <!-- 第一步：基本资料 -->
      <eb-form
        v-show="stepIndex === 0"
        ref="baseFormRef"
        :model="base"
        :rules="baseRules"
        label-width="96px"
        class="sf-form"
      >
        <eb-form-item label="应用名称" prop="name">
          <eb-input v-model="base.name" placeholder="2–30 个字符，创建后可修改" :maxlength="30" show-word-limit />
        </eb-form-item>
        <eb-form-item label="应用类型" prop="type">
          <eb-radio-group v-model="base.type">
            <eb-radio label="web">Web 应用</eb-radio>
            <eb-radio label="mobile">移动应用</eb-radio>
            <eb-radio label="miniapp">小程序</eb-radio>
          </eb-radio-group>
        </eb-form-item>
        <eb-form-item label="应用简介" prop="intro">
          <eb-textarea
            v-model="base.intro"
            :rows="3"
            placeholder="简要说明应用用途，将展示在应用市场（选填）"
            :maxlength="100"
            show-word-limit
          />
        </eb-form-item>
      </eb-form>

      <!-- 第二步：能力与安全 -->
      <eb-form
        v-show="stepIndex === 1"
        ref="capabilityFormRef"
        :model="capability"
        :rules="capabilityRules"
        label-width="96px"
        class="sf-form"
      >
        <eb-form-item label="开通能力" prop="abilities">
          <eb-checkbox-group v-model="capability.abilities">
            <eb-checkbox label="pay">交易支付</eb-checkbox>
            <eb-checkbox label="push">消息推送</eb-checkbox>
            <eb-checkbox label="stats">数据统计</eb-checkbox>
            <eb-checkbox label="kyc">实名认证</eb-checkbox>
          </eb-checkbox-group>
        </eb-form-item>
        <eb-form-item label="频率限制" prop="rateLimit">
          <eb-input-number v-model="capability.rateLimit" :min="10" :max="10000" :step="100" />
          <span class="sf-suffix">次 / 分钟，超限请求返回 429</span>
        </eb-form-item>
        <eb-form-item label="签名校验">
          <eb-switch v-model="capability.signEnabled" active-text="开启" inactive-text="关闭" />
          <span class="sf-suffix">开启后所有请求需携带 HMAC-SHA256 签名</span>
        </eb-form-item>
        <eb-form-item label="回调地址" prop="callbackUrl">
          <eb-input v-model="capability.callbackUrl" placeholder="https://api.example.com/callback" />
        </eb-form-item>
      </eb-form>

      <!-- 第三步：汇总确认 -->
      <div v-show="stepIndex === 2" class="sf-confirm">
        <p class="sf-confirm__tip">提交后将按开通的能力开始计费；应用创建成功后可随时在详情页停用。</p>
        <eb-detail-descriptions title="确认应用信息" :column="2" border :data="confirmData" :items="confirmItems" />
      </div>

      <div class="sf-actions">
        <eb-button v-if="stepIndex > 0" @click="stepIndex -= 1">上一步</eb-button>
        <eb-button v-if="stepIndex < 2" type="primary" @click="next">下一步</eb-button>
        <eb-button v-else type="primary" :loading="submitting" @click="submit">提交创建</eb-button>
      </div>
    </eb-section-card>

    <eb-section-card v-else-if="(state === 'default' || state === 'submitted') && submitted" title="创建结果">
      <eb-result
        status="success"
        title="应用创建成功"
        sub-title="请妥善保存应用凭证，AppSecret 仅在创建时完整展示一次。"
      >
        <template #extra>
          <eb-button @click="resetAll">再创建一个</eb-button>
          <eb-button @click="emit('back')">返回应用列表</eb-button>
        </template>
      </eb-result>
    </eb-section-card>

    <eb-section-card v-else-if="state === 'loading'" title="新建应用">
      <p class="sf-state" role="status">正在加载表单配置…</p>
    </eb-section-card>

    <eb-section-card v-else-if="state === 'error'" title="新建应用">
      <eb-empty-state icon="warning" title="表单配置加载失败" description="请检查网络后重试，已填写内容不会丢失。">
        <template #actions><eb-button type="primary" @click="load">重新加载</eb-button></template>
      </eb-empty-state>
    </eb-section-card>

    <eb-section-card v-else title="新建应用">
      <eb-empty-state icon="file" title="当前暂无可创建的应用类型" description="请联系管理员开通应用接入权限后再试。">
        <template #actions><eb-button @click="emit('back')">返回列表</eb-button></template>
      </eb-empty-state>
    </eb-section-card>
  </div>
</template>

<script setup>
/**
 * 分步创建表单骨架。
 * 结构固定为「步骤条 + 当前步表单 + 上一步/下一步」，确认步只读回显，结果态由提交结果决定。
 */
import { computed, reactive, ref } from 'vue'

const props = defineProps({
  state: { type: String, default: 'default' },
})
const emit = defineEmits(['back', 'created', 'retry'])

const stepIndex = ref(0)
// submitted 既可在提交成功后进入，也可由 state="submitted" 直接演示结果态
const submitted = ref(props.state === 'submitted')
const submitting = ref(false)
const baseFormRef = ref(null)
const capabilityFormRef = ref(null)

// @fill 换成真实表单字段与默认值
const base = reactive({ name: '', type: 'web', intro: '' })
const capability = reactive({ abilities: ['stats'], rateLimit: 600, signEnabled: true, callbackUrl: '' })

const baseRules = {
  name: [
    { required: true, message: '请输入应用名称', trigger: 'blur' },
    { min: 2, max: 30, message: '长度 2–30 个字符', trigger: 'blur' },
  ],
  type: [{ required: true, message: '请选择应用类型', trigger: 'change' }],
}
const capabilityRules = {
  abilities: [{ required: true, type: 'array', min: 1, message: '至少开通一项能力', trigger: 'change' }],
  rateLimit: [{ required: true, type: 'number', message: '请设置频率上限', trigger: 'change' }],
  callbackUrl: [
    { required: true, message: '请输入回调地址', trigger: 'blur' },
    { pattern: /^https?:\/\/.+/, message: '需以 http(s):// 开头', trigger: 'blur' },
  ],
}

const TYPE_LABEL = { web: 'Web 应用', mobile: '移动应用', miniapp: '小程序' }
const ABILITY_LABEL = { pay: '交易支付', push: '消息推送', stats: '数据统计', kyc: '实名认证' }

const confirmData = computed(() => ({
  name: base.name,
  type: TYPE_LABEL[base.type],
  intro: base.intro || '—',
  abilities: capability.abilities.map((item) => ABILITY_LABEL[item]).join('、'),
  rateLimit: `${capability.rateLimit} 次 / 分钟`,
  sign: capability.signEnabled ? '已开启' : '未开启',
  callbackUrl: capability.callbackUrl,
}))
const confirmItems = [
  { prop: 'name', label: '应用名称' },
  { prop: 'type', label: '应用类型' },
  { prop: 'abilities', label: '开通能力', span: 2 },
  { prop: 'rateLimit', label: '频率限制' },
  { prop: 'sign', label: '签名校验' },
  { prop: 'callbackUrl', label: '回调地址', span: 2 },
  { prop: 'intro', label: '应用简介', span: 2 },
]

/** 下一步先校验当前步骤，未通过不前进 */
async function next() {
  const formRef = stepIndex.value === 0 ? baseFormRef.value : capabilityFormRef.value
  try {
    await formRef?.validate?.()
  } catch {
    return
  }
  if (stepIndex.value < 2) stepIndex.value += 1
}

/** @fill 换成真实创建请求；成功后 submitted = true，失败保持当前步骤并提示 */
async function submit() {
  submitting.value = true
  try {
    await Promise.resolve()
    submitted.value = true
    emit('created')
  } finally {
    submitting.value = false
  }
}

function resetAll() {
  stepIndex.value = 0
  submitted.value = false
}

/** @fill 换成加载表单配置/权限的请求；三态由请求结果决定。重试交给外层监听 retry */
function load() {
  emit('retry')
}
void load
</script>

<style scoped>
.sf-page {
  display: flex;
  flex-direction: column;
  gap: var(--eb-space-4);
}
.sf-steps {
  margin-bottom: var(--eb-space-5);
}
.sf-form {
  display: flex;
  flex-direction: column;
  gap: var(--eb-space-4);
}
.sf-suffix {
  margin-left: var(--eb-space-2);
  color: var(--eb-text-secondary);
  font-size: var(--eb-font-small);
}
.sf-confirm {
  display: flex;
  flex-direction: column;
  gap: var(--eb-space-3);
}
.sf-confirm__tip {
  margin: 0;
  padding: var(--eb-space-3);
  color: var(--eb-text-secondary);
  font-size: var(--eb-font-small);
  background: var(--eb-surface-subtle);
  border-radius: var(--eb-radius-control);
}
.sf-actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--eb-space-2);
  margin-top: var(--eb-space-5);
}
.sf-state {
  margin: 0;
  padding: var(--eb-space-5) 0;
  color: var(--eb-text-secondary);
  font-size: var(--eb-font-small);
}
</style>

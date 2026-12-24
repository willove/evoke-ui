<!--
  骨架 · 分步创建表单（step-form）
  主任务：把一个复杂创建任务拆成 2–4 步 → 每步只填一组字段 → 汇总确认 → 提交后看结果与凭证。
  用法：由 evoke scaffold 从计划生成；只替换标 @fill 的字段、校验规则、提交逻辑与文案。
  不要：把十几个字段平铺在一屏；跳过校验直接前进；在确认步嵌套带重复标题与边框的卡片；非默认态重复卡头标题。
-->
<template>
  <!-- recipe: step-form -->
  <!-- primary-audit: 下一步与提交创建互斥呈现，错误态重新加载与结果态再创建各属独立状态屏，任意时刻屏幕只有一个主操作 -->
  <div class="sf-page" :aria-busy="viewState === 'loading'">
    <eb-page-header title="新建应用" subtitle="开放平台 · 应用接入与权限配置" @back="goBack">
      <template #actions>
        <eb-button v-if="viewState !== 'empty'" @click="goBack">
          <eb-icon name="arrow-left" :size="14" />返回列表
        </eb-button>
      </template>
    </eb-page-header>

    <p v-if="backNotice" class="sf-notice" role="status">{{ backNotice }}</p>

    <!-- 主流程：步骤表单与创建结果 -->
    <eb-section-card v-if="viewState === 'default' || viewState === 'submitted'" :title="submitted ? '创建结果' : '应用信息'">
      <template v-if="!submitted">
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

        <!-- 第三步：无边框无重复标题的只读确认 -->
        <div v-show="stepIndex === 2" class="sf-confirm">
          <eb-detail-descriptions :column="2" :border="false" :data="confirmData" :items="confirmItems" />
          <p class="sf-confirm__note">提交后将按开通的能力开始计费；应用创建成功后可随时在详情页停用。</p>
        </div>

        <div class="sf-actions">
          <eb-button v-if="stepIndex > 0" @click="stepIndex -= 1">上一步</eb-button>
          <eb-button v-if="stepIndex < 2" type="primary" @click="next">下一步</eb-button>
          <eb-button v-else type="primary" :loading="submitting" @click="submit">提交创建</eb-button>
        </div>
      </template>

      <template v-else>
        <eb-result
          status="success"
          title="应用创建成功"
          sub-title="请妥善保存应用凭证，AppSecret 仅在创建时完整展示一次。"
        >
          <template #extra>
            <eb-button type="primary" @click="resetAll">再创建一个</eb-button>
            <eb-button @click="goBack">返回应用列表</eb-button>
          </template>
        </eb-result>
        <div class="sf-credential" aria-label="应用接入凭证">
          <div class="sf-credential__row">
            <span class="sf-credential__label">AppId</span>
            <code class="sf-credential__value">{{ credential.appId }}</code>
            <eb-button link size="small" @click="copyCredential('appId')">{{ copiedKey === 'appId' ? '已复制' : '复制' }}</eb-button>
          </div>
          <div class="sf-credential__row">
            <span class="sf-credential__label">AppSecret</span>
            <code class="sf-credential__value">{{ credential.appSecret }}</code>
            <eb-button link size="small" @click="copyCredential('appSecret')">{{ copiedKey === 'appSecret' ? '已复制' : '复制' }}</eb-button>
          </div>
        </div>
      </template>
    </eb-section-card>

    <!-- 非默认状态：PageHeader 下一块简洁无标题面板，不重复「新建应用」卡头 -->
    <eb-section-card v-else-if="viewState === 'loading'">
      <p class="sf-state" role="status">正在加载表单配置…</p>
    </eb-section-card>

    <eb-section-card v-else-if="viewState === 'error'">
      <eb-empty-state icon="warning" title="表单配置加载失败" description="请检查网络后重试，已填写内容不会丢失。">
        <template #actions><eb-button type="primary" @click="load">重新加载</eb-button></template>
      </eb-empty-state>
    </eb-section-card>

    <eb-section-card v-else>
      <eb-empty-state icon="file" title="当前暂无可创建的应用类型" description="请联系管理员开通应用接入权限后再试。">
        <template #actions><eb-button @click="goBack">返回列表</eb-button></template>
      </eb-empty-state>
    </eb-section-card>
  </div>
</template>

<script setup>
/**
 * 分步创建表单骨架。
 * 结构固定为「步骤条 + 当前步表单 + 上一步/下一步」，确认步只读回显，结果态由提交结果或 state="submitted" 驱动。
 */
import { computed, getCurrentInstance, nextTick, reactive, ref, watch } from 'vue'

const props = defineProps({
  state: { type: String, default: 'default' },
})
const emit = defineEmits(['back', 'created', 'retry'])
const instance = getCurrentInstance()

const viewState = ref(props.state)
const stepIndex = ref(0)
const submitted = ref(props.state === 'submitted')
const submitting = ref(false)
const backNotice = ref('')
const copiedKey = ref('')
const baseFormRef = ref(null)
const capabilityFormRef = ref(null)

watch(() => props.state, (val) => {
  viewState.value = val
  submitted.value = val === 'submitted'
})

// @fill 换成真实表单字段与默认值
const base = reactive({ name: '', type: 'web', intro: '' })
const capability = reactive({ abilities: ['stats'], rateLimit: 600, signEnabled: true, callbackUrl: '' })
const credential = ref({ appId: 'eb_app_2048a1c9', appSecret: 'sk_live_9f27c6d4e1b84a05' })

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
  abilities: capability.abilities.map((item) => ABILITY_LABEL[item]).join('、'),
  rateLimit: `${capability.rateLimit} 次 / 分钟`,
  sign: capability.signEnabled ? '已开启' : '未开启',
  callbackUrl: capability.callbackUrl,
  intro: base.intro || '未填写',
}))
const confirmItems = [
  { prop: 'name', label: '应用名称' },
  { prop: 'type', label: '应用类型' },
  { prop: 'abilities', label: '开通能力' },
  { prop: 'rateLimit', label: '频率限制' },
  { prop: 'sign', label: '签名校验' },
  { prop: 'callbackUrl', label: '回调地址' },
  { prop: 'intro', label: '应用简介', span: 2 },
]

/** 下一步先校验当前步骤，未通过不前进 */
async function next() {
  const formRef = stepIndex.value === 0 ? baseFormRef.value : capabilityFormRef.value
  try {
    const valid = await formRef?.validate?.()
    if (valid === false) return
  } catch {
    return
  }
  if (stepIndex.value < 2) stepIndex.value += 1
}

/** @fill 换成真实创建请求；成功后生成凭证并进入 submitted，失败保持当前步骤 */
async function submit() {
  submitting.value = true
  try {
    await Promise.resolve()
    credential.value = {
      appId: `eb_app_${Math.random().toString(36).slice(2, 10)}`,
      appSecret: `sk_live_${Math.random().toString(36).slice(2, 18)}`,
    }
    submitted.value = true
    emit('created', { name: base.name, type: base.type, abilities: [...capability.abilities] })
  } finally {
    submitting.value = false
  }
}

/** 「再创建一个」：清空已填字段、重置步骤与校验提示并退出结果态 */
function resetAll() {
  submitted.value = false
  viewState.value = 'default'
  stepIndex.value = 0
  base.name = ''
  base.type = 'web'
  base.intro = ''
  capability.abilities = ['stats']
  capability.rateLimit = 600
  capability.signEnabled = true
  capability.callbackUrl = ''
  copiedKey.value = ''
  nextTick(() => {
    baseFormRef.value?.clearValidate?.()
    capabilityFormRef.value?.clearValidate?.()
  })
}

async function copyCredential(key) {
  const text = credential.value[key]
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
    }
  } catch {
    // 剪贴板权限被拒时仍给出视觉确认，业务层可降级手动复制
  }
  copiedKey.value = key
  setTimeout(() => {
    if (copiedKey.value === key) copiedKey.value = ''
  }, 1600)
}

function goBack() {
  emit('back')
  if (!instance?.vnode.props?.onBack) backNotice.value = '已记录返回请求；接入应用路由后由路由接管跳转'
}

/** @fill 换成加载表单配置请求；emit retry 的同时本地恢复到 default，外层不监听也有效 */
async function load() {
  emit('retry')
  await Promise.resolve()
  viewState.value = 'default'
}
</script>

<style scoped>
.sf-page {
  display: flex;
  flex-direction: column;
  gap: var(--eb-space-4);
}
.sf-notice {
  margin: 0;
  color: var(--eb-text-muted);
  font-size: var(--eb-font-small);
}
.sf-steps {
  margin-bottom: var(--eb-space-6);
}
.sf-form {
  display: flex;
  flex-direction: column;
}
.sf-suffix {
  margin-left: var(--eb-space-2);
  color: var(--eb-text-secondary);
  font-size: var(--eb-font-small);
}
.sf-confirm {
  display: flex;
  flex-direction: column;
  gap: var(--eb-space-4);
}
.sf-confirm__note {
  margin: 0;
  color: var(--eb-text-muted);
  font-size: var(--eb-font-small);
}
.sf-actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--eb-space-2);
  margin-top: var(--eb-space-6);
}
.sf-credential {
  display: flex;
  max-width: 68ch;
  flex-direction: column;
  gap: var(--eb-space-2);
  margin-top: var(--eb-space-4);
}
.sf-credential__row {
  display: grid;
  grid-template-columns: 96px minmax(0, 1fr) auto;
  align-items: center;
  gap: var(--eb-space-3);
  font-size: var(--eb-font-small);
}
.sf-credential__label {
  color: var(--eb-text-muted);
}
.sf-credential__value {
  color: var(--eb-text);
  font-family: var(--eb-font-family);
  font-variant-numeric: tabular-nums;
  word-break: break-all;
}
.sf-state {
  margin: 0;
  padding: var(--eb-space-4) 0;
  color: var(--eb-text-secondary);
  font-size: var(--eb-font-body);
}
</style>

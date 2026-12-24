<template>
  <div class="af-page">
    <template v-if="view === 'form'">
      <eb-page-header
        title="新建应用"
        subtitle="分步完成基础资料、接口能力与安全配置"
        show-back
        back-text="应用列表"
        @back="backToList"
      />

      <eb-section-card class="af-card">
        <eb-steps :active="stepIndex" align-center class="af-steps">
          <eb-step title="基本资料" description="应用名称与类型" />
          <eb-step title="能力与安全" description="开通能力与接口约束" />
          <eb-step title="确认创建" description="核对信息并提交" />
        </eb-steps>

        <div v-if="!submitted" class="af-body">
          <eb-form
            v-show="stepIndex === 0"
            ref="form0Ref"
            :model="base"
            :rules="baseRules"
            label-width="88px"
            class="af-form"
          >
            <eb-form-item label="应用名称" prop="name">
              <eb-input v-model="base.name" placeholder="2-30 个字符，创建后可修改" :maxlength="30" show-word-limit />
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

          <eb-form
            v-show="stepIndex === 1"
            ref="form1Ref"
            :model="capability"
            :rules="capabilityRules"
            label-width="88px"
            class="af-form"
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
              <div class="af-inline-field">
                <eb-input-number v-model="capability.rateLimit" :min="10" :max="10000" :step="100" />
                <span class="af-suffix">次 / 分钟</span>
              </div>
            </eb-form-item>
            <eb-form-item label="签名校验">
              <div class="af-inline-field">
                <eb-switch v-model="capability.signEnabled" active-text="开启" inactive-text="关闭" />
                <span class="af-suffix">开启后请求需携带 HMAC-SHA256 签名</span>
              </div>
            </eb-form-item>
            <eb-form-item label="回调地址" prop="callbackUrl">
              <eb-input v-model="capability.callbackUrl" placeholder="https://api.example.com/callback" />
            </eb-form-item>
          </eb-form>

          <div v-show="stepIndex === 2" class="af-confirm">
            <p class="af-confirm-note">请核对以下接入信息。提交后应用立即生效，计费按已开通能力结算。</p>
            <eb-detail-descriptions :column="2" :border="false" :data="confirmData" :items="confirmItems" />
          </div>

          <div class="af-actions">
            <eb-button v-if="stepIndex > 0" @click="stepIndex--">上一步</eb-button>
            <eb-button v-if="stepIndex < 2" type="primary" @click="next">下一步</eb-button>
            <eb-button v-else type="primary" :loading="submitting" @click="submit">提交创建</eb-button>
          </div>
        </div>

        <eb-result
          v-else
          status="success"
          title="应用创建成功"
          sub-title="应用已接入开放平台。AppSecret 默认脱敏显示，可临时查看或复制保存。"
        >
          <div class="af-credentials">
            <div class="af-credential">
              <span class="af-credential__label">AppId</span>
              <code class="af-credential__value">{{ credential.appId }}</code>
              <eb-button size="small" text type="primary" @click="copy(credential.appId)">复制</eb-button>
            </div>
            <div class="af-credential">
              <span class="af-credential__label">AppSecret</span>
              <code class="af-credential__value">{{ secretVisible ? credential.appSecret : MASK_SECRET }}</code>
              <eb-button size="small" text @click="secretVisible = !secretVisible">
                {{ secretVisible ? '隐藏' : '显示' }}
              </eb-button>
              <eb-button size="small" text type="primary" @click="copy(credential.appSecret)">复制</eb-button>
            </div>
          </div>
          <template #extra>
            <eb-button @click="resetAndStay">再创建一个</eb-button>
            <eb-button type="primary" @click="backToList">返回应用列表</eb-button>
          </template>
        </eb-result>
      </eb-section-card>
    </template>

    <template v-else>
      <eb-page-header title="应用列表" subtitle="管理已接入开放平台的应用、能力与凭证">
        <template #actions>
          <eb-button type="primary" @click="openCreate">
            <eb-icon name="plus" :size="14" />
            新建应用
          </eb-button>
        </template>
      </eb-page-header>

      <eb-section-card title="已创建应用" class="af-list-card">
        <template #extra>
          <eb-input v-model="listKeyword" placeholder="搜索应用名称或 AppId" clearable style="width: 240px">
            <template #prefix><eb-icon name="search" :size="14" /></template>
          </eb-input>
        </template>
        <eb-data-table
          :columns="appColumns"
          :data="filteredApps"
          :show-pagination="false"
          :show-total="false"
          :operations-width="120"
        >
          <template #name="{ row }">
            <eb-cell-stack :main="row.name" :sub="TYPE_LABEL[row.type] || row.type" />
          </template>
          <template #abilities="{ row }">
            <span>{{ row.abilities.map((a) => ABILITY_LABEL[a]).join('、') }}</span>
          </template>
          <template #status>
            <eb-tag type="success" effect="plain">运行中</eb-tag>
          </template>
          <template #operations="{ row }">
            <eb-button text type="primary" size="small" @click="viewAppCredential(row)">查看凭证</eb-button>
          </template>
        </eb-data-table>
      </eb-section-card>
    </template>

    <eb-dialog v-model="credentialDialogVisible" :title="selectedApp?.name || '应用凭证'" width="500px">
      <div v-if="selectedApp" class="af-dialog-credentials">
        <div class="af-credential">
          <span class="af-credential__label">AppId</span>
          <code class="af-credential__value">{{ selectedApp.appId }}</code>
          <eb-button size="small" text type="primary" @click="copy(selectedApp.appId)">复制</eb-button>
        </div>
        <div class="af-credential">
          <span class="af-credential__label">AppSecret</span>
          <code class="af-credential__value">{{ dialogSecretVisible ? selectedApp.appSecret : MASK_SECRET }}</code>
          <eb-button size="small" text @click="dialogSecretVisible = !dialogSecretVisible">
            {{ dialogSecretVisible ? '隐藏' : '显示' }}
          </eb-button>
          <eb-button size="small" text type="primary" @click="copy(selectedApp.appSecret)">复制</eb-button>
        </div>
      </div>
    </eb-dialog>
  </div>
</template>

<script setup>
import { computed, nextTick, reactive, ref } from 'vue'
import { EbMessage } from '@wil-works/evoke-business-ui'

const emit = defineEmits(['back', 'created'])

const MASK_SECRET = '••••••••••••••••'
const TYPE_LABEL = { web: 'Web 应用', mobile: '移动应用', miniapp: '小程序' }
const ABILITY_LABEL = { pay: '交易支付', push: '消息推送', stats: '数据统计', kyc: '实名认证' }

const view = ref('form')
const listKeyword = ref('')
const apps = reactive([
  { id: 'a-1', name: '云眠商城小程序', type: 'miniapp', abilities: ['pay', 'push'], appId: 'app_9f2c81a04b7e3102', appSecret: 'sk_7c4e91a08d3b62f5e1a9c0472b8d63f1', createdAt: '2026-11-18' },
  { id: 'a-2', name: '门店经营助手', type: 'mobile', abilities: ['push', 'stats'], appId: 'app_31d0f6b8a5c94217', appSecret: 'sk_2b8d40f1c7a953e6d0b4f2891c7a65e3', createdAt: '2026-11-26' },
  { id: 'a-3', name: '供应链协同门户', type: 'web', abilities: ['stats', 'kyc'], appId: 'app_64a1c9e2f0d847b3', appSecret: 'sk_5e1f73b9a2c648d0f3e8b517a0d294c6', createdAt: '2026-12-08' },
])

const filteredApps = computed(() => {
  const kw = listKeyword.value.trim()
  if (!kw) return apps
  return apps.filter((item) => item.name.includes(kw) || item.appId.includes(kw))
})

const appColumns = [
  { prop: 'name', label: '应用', slot: 'name', minWidth: 160 },
  { prop: 'appId', label: 'AppId', minWidth: 170 },
  { prop: 'abilities', label: '开通能力', slot: 'abilities', minWidth: 150 },
  { prop: 'createdAt', label: '创建日期', width: 110 },
  { prop: 'status', label: '状态', slot: 'status', width: 90 },
]

const stepIndex = ref(0)
const submitted = ref(false)
const submitting = ref(false)
const secretVisible = ref(false)
const dialogSecretVisible = ref(false)
const credentialDialogVisible = ref(false)
const selectedApp = ref(null)
const credential = reactive({ appId: '', appSecret: '' })

const base = reactive({ name: '', type: 'web', intro: '' })
const capability = reactive({
  abilities: ['stats'],
  rateLimit: 600,
  signEnabled: true,
  callbackUrl: '',
})

const form0Ref = ref(null)
const form1Ref = ref(null)

const baseRules = {
  name: [
    { required: true, message: '请输入应用名称', trigger: 'blur' },
    { min: 2, max: 30, message: '长度 2-30 个字符', trigger: 'blur' },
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

async function next() {
  const formRef = stepIndex.value === 0 ? form0Ref.value : form1Ref.value
  try {
    await formRef.validate()
  } catch {
    EbMessage.warning('请先完善当前步骤的必填信息')
    return
  }
  stepIndex.value++
}

const confirmData = computed(() => ({
  name: base.name,
  type: TYPE_LABEL[base.type] || base.type,
  intro: base.intro || '—',
  abilities: capability.abilities.map((a) => ABILITY_LABEL[a]).filter(Boolean).join('、'),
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

function randomToken(prefix, length) {
  const chars = 'abcdef0123456789'
  let s = ''
  for (let i = 0; i < length; i++) s += chars[Math.floor(Math.random() * chars.length)]
  return prefix + s
}

function submit() {
  if (submitting.value) return
  submitting.value = true
  setTimeout(() => {
    credential.appId = randomToken('app_', 16)
    credential.appSecret = randomToken('sk_', 32)
    apps.unshift({
      id: `a-${Date.now()}`,
      name: base.name,
      type: base.type,
      abilities: [...capability.abilities],
      appId: credential.appId,
      appSecret: credential.appSecret,
      createdAt: new Date().toISOString().slice(0, 10),
    })
    submitting.value = false
    secretVisible.value = false
    submitted.value = true
    emit('created', { name: base.name, appId: credential.appId })
    EbMessage.success('应用创建成功，已加入应用列表')
  }, 600)
}

async function copy(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
    } else {
      const el = document.createElement('textarea')
      el.value = text
      document.body.appendChild(el)
      el.select()
      document.execCommand('copy')
      el.remove()
    }
    EbMessage.success('已复制')
  } catch {
    EbMessage.warning('自动复制受限，请点「显示」后手动复制')
  }
}

function resetFormState() {
  Object.assign(base, { name: '', type: 'web', intro: '' })
  Object.assign(capability, { abilities: ['stats'], rateLimit: 600, signEnabled: true, callbackUrl: '' })
  stepIndex.value = 0
  submitted.value = false
  secretVisible.value = false
  nextTick(() => {
    form0Ref.value?.clearValidate()
    form1Ref.value?.clearValidate()
  })
}

function resetAndStay() {
  resetFormState()
}

function openCreate() {
  resetFormState()
  view.value = 'form'
}

function backToList() {
  view.value = 'list'
  emit('back')
}

function viewAppCredential(row) {
  selectedApp.value = row
  dialogSecretVisible.value = false
  credentialDialogVisible.value = true
}
</script>

<style scoped>
.af-page {
  max-width: 960px;
  margin: 0 auto;
}
.af-card {
  border-radius: var(--eb-radius-panel);
}
.af-steps {
  max-width: 640px;
  margin: 0 auto var(--eb-space-8);
}
.af-body {
  max-width: 640px;
  margin: 0 auto;
}
.af-form {
  max-width: 560px;
}
.af-form :deep(.eb-input),
.af-form :deep(.eb-textarea),
.af-form :deep(.eb-select) {
  width: 100%;
}
.af-inline-field {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--eb-space-3);
}
.af-suffix {
  font-size: var(--eb-font-small);
  color: var(--eb-text-secondary);
}
.af-confirm {
  max-width: 600px;
}
.af-confirm-note {
  margin: 0 0 var(--eb-space-4);
  font-size: var(--eb-font-body);
  color: var(--eb-text-secondary);
}
.af-actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--eb-space-2);
  max-width: 560px;
  margin-top: var(--eb-space-8);
  padding-top: var(--eb-space-4);
  border-top: 1px solid var(--eb-border);
}
.af-credentials,
.af-dialog-credentials {
  display: flex;
  flex-direction: column;
  gap: var(--eb-space-2);
  margin: var(--eb-space-4) auto;
  padding: var(--eb-space-4);
  max-width: 560px;
  text-align: left;
  background: var(--eb-surface-subtle);
  border-radius: var(--eb-radius-panel);
}
.af-credential {
  display: flex;
  align-items: center;
  gap: var(--eb-space-3);
  min-width: 0;
}
.af-credential__label {
  width: 76px;
  flex-shrink: 0;
  font-weight: 600;
  color: var(--eb-text-secondary);
}
.af-credential__value {
  flex: 1;
  min-width: 0;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: var(--eb-font-body);
  word-break: break-all;
  color: var(--eb-text);
}
.af-list-card {
  border-radius: var(--eb-radius-panel);
}
</style>

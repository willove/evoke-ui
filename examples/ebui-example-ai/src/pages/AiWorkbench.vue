<template>
  <eb-app-shell
    class="ai-shell"
    title="云眠数科"
    subtitle="智能运营助手"
    logo-text="云"
    :collapsed="collapsed"
    :is-dark="isDark"
    :active-menu="activeConversationId"
    :active-title="activeConversation.title"
    :breadcrumb-items="[{ label: '智能运营助手' }, { label: activeConversation.title }]"
    :searchable="false"
    @update:collapsed="collapsed = $event"
  >
    <template #menu>
      <eb-menu-item-group title="场景会话">
        <eb-menu-item
          v-for="item in conversations"
          :key="item.id"
          :index="item.id"
          @click="switchConversation(item.id)"
        >
          <eb-icon :name="item.icon || 'message'" :size="16" />
          <span>{{ item.title }}</span>
        </eb-menu-item>
      </eb-menu-item-group>
      <eb-menu-item index="new-conversation" class="ai-new-menu-item" @click="createConversation">
        <eb-icon name="plus" :size="16" />
        <span>新建会话</span>
      </eb-menu-item>
    </template>

    <template #topbar-actions>
      <div class="ai-account">
        <eb-avatar :size="28">运</eb-avatar>
        <span class="ai-account__name">运营分析组</span>
      </div>
    </template>

    <div class="ai-workbench">
      <eb-ai-console
        ref="consoleRef"
        :engine="engine"
        :welcome="{ title: '今天想分析什么经营问题？', highlight: '经营问题', subtitle: '查询渠道指标、拆解转化漏斗或生成活动复盘报告' }"
        :examples="EXAMPLES"
        :scenes="SCENES"
        v-model:scene="scene"
        :capabilities="CAPABILITIES"
        v-model:active-capabilities="activeCapabilities"
        :models="MODELS"
        v-model:model="model"
        placeholder="描述你要分析的经营指标、渠道或活动…"
        :quota="{ label: '本月额度剩余 82%', percent: 82 }"
        :context="contextUsage"
        :status="statusInfo"
        :status-stoppable="engine.loading.value"
        @status-queue="onStatusQueue"
        :transport="transport"
        queueable
        stoppable
        chat-height="none"
        @stop="onStop"
        @send="onConsoleSend"
        @quota-click="quotaVisible = true"
        :approval="approval"
        @approval-respond="onApprovalRespond"
        :question="question"
        @question-respond="onQuestionRespond"
      >
        <template #input-prepend>
          <eb-chat-queue
            v-if="engine.pending.value.length"
            :items="engine.pending.value"
            @remove="engine.dequeue"
            @clear="engine.clearQueue"
            @recall="onQueueRecall"
            @send-now="onQueueSendNow"
          />
        </template>
      </eb-ai-console>
    </div>

    <eb-dialog v-model="quotaVisible" title="本月智能分析额度" width="440px">
      <p class="ai-quota-text">本月团队共享额度已使用 18%，剩余 82%。深度思考与外部检索单次消耗高于普通问答，额度按自然月自动重置。</p>
      <template #footer>
        <eb-button type="primary" @click="quotaVisible = false">知道了</eb-button>
      </template>
    </eb-dialog>
  </eb-app-shell>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, ref } from 'vue'
import { EbMessage, useDarkMode } from '@wil-works/evoke-business-ui'
import { useChatEngine } from '@wil-works/evoke-chat'
import { SCENES, CAPABILITIES, MODELS, EXAMPLES, buildReply } from '../mock.js'

const { isDark } = useDarkMode()
const collapsed = ref(false)

const scene = ref('diagnose')
const activeCapabilities = ref([])
const model = ref('qwen-max')
const consoleRef = ref(null)
const quotaVisible = ref(false)

let seedSeq = 0
function seedMessage(role, content) {
  seedSeq += 1
  return {
    id: `seed-${seedSeq}`,
    role,
    content,
    status: 'done',
    attachments: [],
    thinkContent: '',
    createdAt: Date.now() - (10 - seedSeq) * 60000,
  }
}

const conversations = ref([
  {
    id: 'conv-business',
    title: '经营分析',
    icon: 'funds',
    scene: 'data',
    messages: [],
  },
  {
    id: 'conv-channel',
    title: '渠道诊断',
    icon: 'compass',
    scene: 'diagnose',
    messages: [
      seedMessage('user', '信息流渠道最近两周新增为什么下降？'),
      seedMessage('assistant', '信息流新增回落主要受 **CPM 上涨 20%** 影响：\n\n1. 投放预算未同步上调时，曝光量被动收缩约 15%；\n2. 次周留存稳定在 41%，说明承接环节未出现明显恶化；\n3. 建议优先压降 ROI 低于 1.5 的计划，把预算转向高转化素材组。'),
    ],
  },
  {
    id: 'conv-campaign',
    title: '活动复盘',
    icon: 'file-text',
    scene: 'report',
    messages: [
      seedMessage('user', '618 大促复盘的汇报结构怎么组织？'),
      seedMessage('assistant', '建议按「结果—拆解—归因—行动」四段组织：\n\n| 章节 | 核心指标 | 回答的问题 |\n| --- | --- | --- |\n| 大盘结果 | GMV / 支付订单数 / 退款率 | 目标是否达成 |\n| 流量结构 | 付费、自然、私域占比 | 增量来自哪里 |\n| 转化漏斗 | 各层转化率 | 流失卡在哪一环 |\n| 改进行动 | 负责人 + 完成时间 | 下次如何复用 |'),
    ],
  },
])

const activeConversationId = ref(conversations.value[0].id)
const activeConversation = computed(() =>
  conversations.value.find((c) => c.id === activeConversationId.value) || conversations.value[0],
)

const engine = useChatEngine({ initialMessages: activeConversation.value.messages, onSend: transport })

function stopPendingStreams() {
  turnSeq += 1
  if (timer) {
    clearInterval(timer)
    timer = null
  }
  finishStream?.()
  finishStream = null
  if (approval.value && !approval.value.status) {
    approvalResolve?.('rejected')
    approvalResolve = null
  }
  approval.value = null
  if (question.value && !question.value.status) {
    questionResolve?.(null)
    questionResolve = null
  }
  question.value = null
  if (engine.loading.value) {
    const current = engine.assistantMessage.value
    if (current) engine.cancelMessage(current.id)
  }
  engine.loading.value = false
  engine.pending.value = []
}

function switchConversation(id) {
  if (id === activeConversationId.value) return
  const target = conversations.value.find((c) => c.id === id)
  if (!target) return
  stopPendingStreams()
  activeConversation.value.messages = engine.messages.value
  activeConversationId.value = target.id
  scene.value = target.scene
  engine.messages.value = target.messages
}

function createConversation() {
  stopPendingStreams()
  activeConversation.value.messages = engine.messages.value
  const conv = {
    id: `conv-${Date.now()}`,
    title: `新会话 ${conversations.value.length + 1}`,
    icon: 'message',
    scene: 'diagnose',
    messages: [],
  }
  conversations.value.push(conv)
  activeConversationId.value = conv.id
  scene.value = conv.scene
  engine.messages.value = conv.messages
  nextTick(() => consoleRef.value?.focus?.())
}

function onConsoleSend(payload) {
  const conv = activeConversation.value
  if (conv.title.startsWith('新会话') && payload?.text) {
    conv.title = payload.text.slice(0, 12)
    conv.scene = payload.scene || conv.scene
  }
}

function onQueueRecall(id) {
  const item = engine.pending.value.find((i) => i.id === id)
  if (!item) return
  engine.dequeue(id)
  consoleRef.value?.setDraft(item.content || '')
  consoleRef.value?.focus?.()
}

async function onQueueSendNow(id) {
  const item = engine.pending.value.find((i) => i.id === id)
  if (!item) return
  engine.dequeue(id)
  const streaming = engine.messages.value.find((m) => m.status === 'streaming' || m.status === 'pending')
  if (streaming) {
    engine.cancelMessage(streaming.id)
    await transport.cancel?.()
    await new Promise((resolve) => setTimeout(resolve, 0))
  }
  consoleRef.value?.send?.(item.content || '')
}

const demoPhase = ref('')
const demoPhaseAt = ref(0)
const now = ref(Date.now())
let tickTimer = null

function markPhase(next) {
  demoPhase.value = next
  demoPhaseAt.value = Date.now()
  if (!tickTimer) tickTimer = setInterval(() => { now.value = Date.now() }, 500)
}

const statusInfo = computed(() => {
  const queued = engine.pending.value.length || undefined
  if (approval.value && !approval.value.status) return { phase: 'approval', queue: queued }
  if (question.value && !question.value.status) return { phase: 'question', queue: queued }
  if (engine.loading.value) {
    const elapsed = Math.max(0, now.value - demoPhaseAt.value)
    if (demoPhase.value === 'tool') return { phase: 'running', tool: '经营数据检索', elapsed, queue: queued }
    if (demoPhase.value === 'think') return { phase: 'thinking', elapsed, queue: queued }
    return { phase: 'running', elapsed, queue: queued }
  }
  if (queued) return { phase: 'queued', queue: queued }
  return null
})

function onStatusQueue() {
  const first = engine.pending.value[0]
  if (!first) return
  onQueueRecall(first.id)
  EbMessage.info('已取回一条排队消息到输入框')
}

const contextUsage = computed(() => {
  const chars = engine.messages.value.reduce((n, m) => n + (m.content?.length || 0), 0)
  const system = 6200
  const tools = 4100
  const messages = Math.round(chars / 2.5)
  return { used: system + tools + messages, capacity: 32000, breakdown: { system, tools, messages } }
})

let timer = null
let finishStream = null
let turnSeq = 0
const approval = ref(null)
let approvalResolve = null

function askApproval(request) {
  approval.value = request
  return new Promise((resolve) => { approvalResolve = resolve })
}

function onApprovalRespond(outcome) {
  if (approval.value) {
    approval.value = { ...approval.value, status: outcome === 'rejected' ? 'rejected' : 'approved' }
  }
  approvalResolve?.(outcome)
  approvalResolve = null
  setTimeout(() => { approval.value = null }, 900)
}

const question = ref(null)
let questionResolve = null

function askQuestion(request) {
  question.value = request
  return new Promise((resolve) => { questionResolve = resolve })
}

function onQuestionRespond(answer) {
  if (question.value) {
    question.value = { ...question.value, status: answer?.status || 'answered' }
  }
  questionResolve?.(answer)
  questionResolve = null
  setTimeout(() => { question.value = null }, 900)
}

const METRIC_TABLE_MD = [
  '',
  '',
  '| 渠道 | 新增用户（周） | 环比 | 次周留存 |',
  '| --- | ---: | ---: | ---: |',
  '| 信息流投放 | 48,200 | -15.4% | 39.6% |',
  '| 自然搜索 | 31,650 | +2.8% | 44.1% |',
  '| 私域裂变 | 18,940 | +9.6% | 47.2% |',
].join('\n')

const SEARCH_OUTPUT = '渠道指标查询结果：\n1. 信息流 CPM 环比上涨 20%，新增曝光量下降 15%；\n2. 自然搜索流量占比提升 2.1 个百分点，次周留存 44.1%；\n3. 私域裂变新增环比增长 9.6%，是近期增量最稳定的来源。\n'

async function transport(content, attachments, context) {
  const myTurn = ++turnSeq
  const ctx = {
    ...context,
    scene: context?.scene || scene.value,
    model: context?.model || model.value,
    capabilities: Array.isArray(context?.capabilities) ? context.capabilities : activeCapabilities.value,
  }
  const useWeb = ctx.capabilities.includes('web')
  const webAllowed = useWeb
    ? (await askApproval({
      id: `ap-${Date.now()}`,
      toolName: 'metric_query',
      reason: '查询实时渠道指标库并汇总近 4 周经营数据',
      detail: content,
    })) === 'allowed-once'
    : false

  if (myTurn !== turnSeq) return
  const { think, body } = buildReply(content, ctx)
  let scopeNote = ''
  if (webAllowed) {
    const options = [
      { key: 'mom', label: '环比', recommended: true },
      { key: 'yoy', label: '同比' },
      { key: 'qoq', label: '按季度' },
    ]
    const answer = await askQuestion({
      id: `q-${Date.now()}`,
      items: [{ id: 'scope', question: '指标对比按哪个统计口径？', options }],
    })
    const picked = answer?.answers?.[0]
    const hit = options.find((o) => picked?.selected?.includes(o.key))
    if (hit) scopeNote = `已按「${hit.label}」口径对比近 4 周数据。\n\n`
  }
  if (myTurn !== turnSeq) return
  const prefix = [
    attachments.length ? `已读取 ${attachments.length} 个附件，将结合其内容作答。\n\n` : '',
    useWeb && !webAllowed ? '未授权查询外部数据源，本次基于已有上下文作答。\n\n' : '',
    scopeNote,
  ].join('')
  const fullBody = prefix + body + (webAllowed ? METRIC_TABLE_MD : '')
  const msg = engine.createAssistantMessage()

  let thinkIndex = 0
  let bodyIndex = 0
  let toolId = null
  let summaryToolId = null
  let toolIndex = 0
  let phase = webAllowed ? 'tool' : (think ? 'think' : 'body')
  markPhase(phase)

  return new Promise((resolve) => {
    function finish() {
      if (timer) {
        clearInterval(timer)
        timer = null
      }
      finishStream = null
      resolve()
    }

    function tick() {
      if (phase === 'tool') {
        if (!toolId) {
          toolId = engine.startToolCall(msg.id, { name: 'metric_query', label: '查询渠道指标库', args: { metric: 'uv, cpm, retention', range: 'last_4w' } })
          summaryToolId = engine.startToolCall(msg.id, { name: 'report_summary', label: '汇总周报数据', args: { dimensions: ['channel', 'week'] } })
          engine.appendToolCallResult(msg.id, summaryToolId, '已汇总 12 个渠道分组的 4 周均值，无缺失日期')
          engine.completeToolCall(msg.id, summaryToolId)
        }
        engine.appendToolCallResult(msg.id, toolId, SEARCH_OUTPUT.slice(toolIndex, toolIndex + 4))
        toolIndex += 4
        if (toolIndex >= SEARCH_OUTPUT.length) {
          engine.completeToolCall(msg.id, toolId)
          phase = think ? 'think' : 'body'
          markPhase(phase)
        }
        return
      }
      if (phase === 'think') {
        engine.appendThinkContent(msg.id, think.slice(thinkIndex, thinkIndex + 4))
        thinkIndex += 4
        if (thinkIndex >= think.length) {
          engine.stopThinking(msg.id)
          phase = 'body'
          markPhase(phase)
        }
        return
      }
      engine.appendContent(msg.id, fullBody.slice(bodyIndex, bodyIndex + 4))
      bodyIndex += 4
      if (bodyIndex >= fullBody.length) {
        engine.completeMessage(msg.id)
        engine.setUsage(msg.id, {
          promptTokens: 1280,
          completionTokens: 386,
          cacheReadTokens: 960,
          reasoningTokens: think ? 264 : 0,
          ttftMs: 640,
          tokensPerSecond: 38.4,
        })
        finish()
      }
    }

    finishStream = finish
    timer = setInterval(tick, 24)
  })
}

function onStop() {
  if (timer) {
    clearInterval(timer)
    timer = null
  }
  finishStream?.()
  const current = engine.assistantMessage.value
  if (current) engine.cancelMessage(current.id)
}

onBeforeUnmount(() => {
  if (tickTimer) clearInterval(tickTimer)
  stopPendingStreams()
})
</script>

<style scoped>
.ai-account {
  display: inline-flex;
  align-items: center;
  gap: var(--eb-space-2);
  margin-left: var(--eb-space-2);
}
.ai-account__name {
  font-size: var(--eb-font-body);
  color: var(--eb-text);
}
.ai-shell :deep(.eb-layout__content) {
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.ai-workbench {
  flex: 1;
  min-height: 0;
  width: min(880px, 100%);
  margin: 0 auto;
  display: flex;
  flex-direction: column;
}
.ai-workbench :deep(.eb-ai-console) {
  flex: 1;
  min-height: 0;
}
.ai-workbench :deep(.eb-ai-console__main) {
  flex: 1;
  min-height: 0;
}
.ai-workbench :deep(.eb-ai-console__chat) {
  flex: 1;
  min-height: 0;
  max-height: none !important;
}
.ai-workbench :deep(.eb-ai-console__input) {
  flex-shrink: 0;
}
.ai-quota-text {
  margin: 0;
  line-height: 1.7;
  color: var(--eb-text-secondary);
}
</style>

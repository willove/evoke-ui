<!--
  案例 · AI 排障助手（基于 @wil-works/evoke-chat 的 EbAiConsole 与 useChatEngine）
  说明：属于对话工作台视图，不是落地页；仓库现有 32 个配方无聊天页配方，故参考
  examples/ebui-example-ai 的 engine + transport 模式组合。
  本地模拟 transport：只有用户发送或点击示例问题后才启动工具卡与流式文本，首屏默认态完全静止。
-->
<template>
  <div class="ca-shell">
    <aside class="ca-rail" aria-label="会话列表">
      <div class="ca-rail__brand">
        <span class="ca-rail__dot" aria-hidden="true" />
        <span>观澜 · 排障助手</span>
      </div>
      <eb-button size="small" class="ca-rail__new" @click="createConversation">
        <eb-icon name="plus" :size="14" />新对话
      </eb-button>
      <ul class="ca-rail__list">
        <li v-for="c in conversations" :key="c.id">
          <button
            type="button"
            class="ca-session"
            :class="{ 'is-active': c.id === activeId }"
            @click="switchConversation(c.id)"
          >
            <span class="ca-session__title">{{ c.title }}</span>
            <span class="ca-session__meta">{{ c.id === activeId ? engine.messages.value.length : c.messages.length }} 条消息</span>
          </button>
        </li>
      </ul>
      <p class="ca-rail__tip">本地模拟流式回复，不发送真实请求。</p>
    </aside>

    <div class="ca-main">
      <EbAiConsole
        :engine="engine"
        :welcome="welcome"
        :examples="examples"
        placeholder="描述异常现象、接口名或告警编号…"
        :transport="transport"
        stoppable
        chat-height="none"
        @stop="onStop"
        @send="onSend"
      />
    </div>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, ref } from 'vue'
import { EbAiConsole, useChatEngine } from '@wil-works/evoke-chat'

const welcome = {
  title: '先缩范围，再找根因',
  highlight: '根因',
  subtitle: '告诉我哪条接口变慢、哪次发版异常，或直接把告警现象贴过来。',
}

const examples = [
  'billing-api 最近一小时 p99 延迟翻倍，帮我定位原因',
  '今晚 v2.4.0 准备灰度发布，帮我评估风险点',
  '总结当前未恢复的告警并给出处理优先级',
]

function seedMessage(id, role, content) {
  return { id, role, content, status: 'done', attachments: [], thinkContent: '' }
}

const conversations = ref([
  { id: 'conv-billing', title: 'billing-api 延迟突增', messages: [] },
  {
    id: 'conv-release',
    title: 'v2.4.0 灰度风险评估',
    messages: [
      seedMessage('seed-u1', 'user', '今晚 v2.4.0 灰度上线，先看下有哪些历史问题要注意'),
      seedMessage(
        'seed-a1',
        'assistant',
        '翻了近 14 天变更记录，重点留意两处：\n\n1. **连接池默认值下调**：灰度实例不要直接全量切流，先观察 15 分钟；\n2. **缓存键前缀变更**：确认预热脚本已跑完再放量。\n\n建议灰度比例 5% → 25% → 100% 三档推进。',
      ),
    ],
  },
  {
    id: 'conv-sql',
    title: '慢查询索引复盘',
    messages: [
      seedMessage('seed-u2', 'user', 'orders 表按租户加分页查询突然变慢'),
      seedMessage('seed-a2', 'assistant', '建议先跑 `EXPLAIN ANALYZE` 确认是否回表过多，再考虑联合索引 `(tenant_id, created_at DESC)`。'),
    ],
  },
])

const activeId = ref('conv-billing')
const activeConversation = computed(() => conversations.value.find((c) => c.id === activeId.value) || conversations.value[0])

let turnSeq = 0
let activeTimer = null
let activeResolve = null
let activeMsgId = null

const engine = useChatEngine({ initialMessages: conversations.value[0].messages, onSend: transport })

function buildReply(question) {
  if (/灰度|v2\.4\.0|发布/.test(question)) {
    return {
      toolLabel: '检索历史发版与变更记录',
      toolArgs: { version: 'v2.4.0', window: '14d' },
      toolResult: '命中 2 次关联回滚记录，涉及连接池参数与缓存键前缀',
      body: '今晚灰度风险整体**可控**，建议盯紧两个历史高发点：\n\n1. **连接池上限从 50 下调到 32**：切流后前 10 分钟重点看 `pool_wait` 指标，超过 5ms 立即回退。\n2. **缓存前缀变更**：上线前先确认 `warm-cache` Job 在目标集群跑完。\n\n| 阶段 | 流量比例 | 建议观察时长 | 放行条件 |\n| --- | --- | --- | --- |\n| 一档 | 5% | 15 分钟 | p99 波动 < 5% |\n| 二档 | 25% | 20 分钟 | 错误率无新增 |\n| 三档 | 100% | — | 告警无新增 |\n\n需要我把这份清单整理成值班群通告吗？',
    }
  }
  if (/告警|优先级|未恢复/.test(question)) {
    return {
      toolLabel: '汇总未恢复告警队列',
      toolArgs: { status: 'firing', groupBy: 'service' },
      toolResult: '当前未恢复告警 4 条：P1 一条、P2 两条、P3 一条',
      body: '当前未恢复的 **4 条告警**按处理顺序建议如下：\n\n1. **P1 · billing-db 磁盘水位 92%**：先做只读清理与临时扩容，避免写入失败扩散。\n2. **P2 · auth-token 错误率 1.8%**：错误集中在一个旧版本客户端，先联系客服推送强制升级提示。\n3. **P3 · 离线报表延迟 12 分钟**：未影响线上交易，放到工作时段处理即可。\n\n核心原则是先保住写入链路，再处理体验降级。',
    }
  }
  return {
    toolLabel: '查询链路拓扑与发布记录',
    toolArgs: { service: 'billing-api', window: '1h' },
    toolResult: '沿 billing-api 追踪 1,240 条慢链路，82% 卡在 redis-cache 读取；20 分钟前有配置发布',
    body: '定位结果：**瓶颈不在应用代码，而在下游缓存**。\n\n1. **82% 的慢请求卡在 `redis-cache` 读取**：p99 从 12ms 涨到 310ms，其余计算段耗时基本不变。\n2. **关联变更**：20 分钟前配置中心推送了新连接池参数，部分实例长连接被集中回收，造成重连抖动。\n\n**建议动作**：\n- 先把配置中心该批次参数回滚或灰度到 2 个实例验证；\n- 给 `redis-cache` 客户端打开重连抖动退避，避免同一秒集中重连。\n\n回滚后一般 **2–3 分钟内**指标会回落。',
  }
}

function clearActiveStream(cancelStatus = false) {
  turnSeq += 1
  if (activeTimer) {
    clearInterval(activeTimer)
    activeTimer = null
  }
  if (cancelStatus && activeMsgId) {
    engine.cancelMessage(activeMsgId)
  }
  const resolve = activeResolve
  activeResolve = null
  activeMsgId = null
  if (resolve) resolve()
}

function onStop() {
  clearActiveStream(true)
  engine.loading.value = false
}

function onSend(payload) {
  const conv = activeConversation.value
  const text = typeof payload === 'string' ? payload : payload?.text
  if (conv.title === '新对话' && text) conv.title = text.slice(0, 14)
}

async function transport(content) {
  const myTurn = ++turnSeq
  if (activeTimer) clearInterval(activeTimer)
  const plan = buildReply(String(content || ''))
  const msg = engine.createAssistantMessage()
  activeMsgId = msg.id

  let toolId = null
  let index = 0
  let phase = 'tool'

  return new Promise((resolve) => {
    activeResolve = resolve
    const finish = () => {
      if (activeTimer) {
        clearInterval(activeTimer)
        activeTimer = null
      }
      if (myTurn === turnSeq) {
        engine.completeMessage(msg.id)
      }
      activeResolve = null
      activeMsgId = null
      resolve()
    }

    activeTimer = setInterval(() => {
      if (myTurn !== turnSeq) {
        finish()
        return
      }
      if (phase === 'tool') {
        if (!toolId) {
          toolId = engine.startToolCall(msg.id, { name: 'telemetry_query', label: plan.toolLabel, args: plan.toolArgs })
        }
        engine.appendToolCallResult(msg.id, toolId, plan.toolResult)
        engine.completeToolCall(msg.id, toolId)
        phase = 'body'
        return
      }
      index += 6
      engine.appendContent(msg.id, plan.body.slice(index - 6, index))
      if (index >= plan.body.length) finish()
    }, 28)
  })
}

function switchConversation(id) {
  if (id === activeId.value) return
  clearActiveStream(true)
  engine.loading.value = false
  const prev = activeConversation.value
  prev.messages = engine.messages.value
  activeId.value = id
  engine.messages.value = activeConversation.value.messages
}

function createConversation() {
  clearActiveStream(true)
  engine.loading.value = false
  activeConversation.value.messages = engine.messages.value
  const id = `conv-new-${conversations.value.length + 1}`
  conversations.value.push({ id, title: '新对话', messages: [] })
  activeId.value = id
  engine.messages.value = []
}

onBeforeUnmount(() => {
  clearActiveStream(true)
})
</script>

<style>
.ca-shell {
  height: 100vh;
  display: flex;
  overflow: hidden;
  background: var(--eb-bg-color, var(--ev-bg-page));
  color: var(--eb-text-color-primary);
}
.ca-rail {
  width: 216px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  gap: var(--eb-space-3);
  padding: var(--eb-space-4) var(--eb-space-3);
  border-right: 1px solid var(--eb-border-color-light);
  background: var(--eb-bg-color-overlay, var(--ev-bg-soft));
}
.ca-rail__brand {
  display: flex;
  align-items: center;
  gap: var(--eb-space-2);
  font-size: 14px;
  font-weight: 600;
  color: var(--eb-text-color-primary);
}
.ca-rail__dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--eb-color-primary);
}
.ca-rail__new {
  width: 100%;
}
.ca-rail__list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.ca-session {
  width: 100%;
  text-align: left;
  border: 0;
  background: transparent;
  padding: 8px 10px;
  border-radius: 6px;
  cursor: pointer;
  color: var(--eb-text-color-primary);
}
.ca-session:hover {
  background: rgba(var(--eb-color-primary-rgb), 0.06);
}
.ca-session.is-active {
  background: rgba(var(--eb-color-primary-rgb), 0.12);
}
.ca-session__title {
  display: block;
  font-size: 13px;
  font-weight: 500;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.ca-session.is-active .ca-session__title {
  color: var(--eb-color-primary);
}
.ca-session__meta {
  display: block;
  margin-top: 3px;
  font-size: 11px;
  color: var(--eb-text-color-secondary);
}
.ca-rail__tip {
  margin: auto 0 0;
  font-size: 11px;
  line-height: 1.5;
  color: var(--eb-text-color-secondary);
}
.ca-main {
  flex: 1;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
}
.ca-main .eb-ai-console {
  flex: 1;
  min-height: 0;
  width: 100%;
}
.ca-main .eb-ai-console__main,
.ca-main .eb-ai-console__chat {
  flex: 1;
  min-height: 0;
  max-height: none !important;
}
.ca-main .eb-ai-console__input {
  flex-shrink: 0;
}
html.dark .ca-main {
  --eb-border-color-light: #3d3d4c;
}
@media (max-width: 760px) {
  .ca-rail {
    display: none;
  }
}
</style>

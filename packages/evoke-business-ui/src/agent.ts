import { AgentPlugin, agentTools, createAgent, registerTools } from 'reka-ui/agent'

export const agentAttributes = {
  hidden: 'data-agent-hidden',
  secret: 'data-agent-secret',
  confirm: 'data-agent-confirm',
} as const

/**
 * 声明某个动作必须由人授权后才能执行。
 * 用法：<div v-bind="confirmMark('删除整条客户档案，不可恢复')">...</div>
 */
export function confirmMark(reason: string): Record<string, string> {
  return { [agentAttributes.confirm]: reason }
}

export function secretMark(): Record<string, boolean> {
  return { [agentAttributes.secret]: true }
}

export function hiddenMark(): Record<string, boolean> {
  return { [agentAttributes.hidden]: true }
}

/**
 * 必须在 app.mount() 之前创建；桥接器只接管组件模型与原生表单控件，
 * 关闭/未启用时零副作用。配合 AgentPlugin 可自动完成 Vue 注入与卸载清理。
 */
export function createEvokeAgent(options?: Parameters<typeof createAgent>[0]) {
  return createAgent(options)
}

export { AgentPlugin, agentTools, registerTools }

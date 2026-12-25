import { describe, expect, it } from 'vitest'
import { createApp, h, ref } from 'vue'
import { EbButton, EbInput, confirmMark, createEvokeAgent } from '../src'

interface BridgeAgent {
  snapshot: (input?: Record<string, never>) => Promise<unknown> | unknown
  query: (input: Record<string, unknown>) => Promise<unknown> | unknown
  act: (input: Record<string, unknown>) => Promise<unknown> | unknown
  destroy?: () => void
}

describe('Evoke Agent Bridge（reka-ui/agent 与 Eb 原生控件协同）', () => {
  it('snapshot 读取 Eb 原生 input/button，confirm 标记拦截未授权点击，secret 不泄露', async () => {
    const host = document.createElement('div')
    document.body.appendChild(host)

    const projectName = ref('')
    const app = createApp({
      render: () => [
        h('label', { for: 'project-name' }, 'Project name'),
        h(EbInput, {
          id: 'project-name',
          modelValue: projectName.value,
          'onUpdate:modelValue': (v: unknown) => { projectName.value = String(v ?? '') },
        }),
        h('div', { ...confirmMark('Deletes the project for everyone.') }, [
          h(EbButton, { class: 'delete-btn' }, () => 'Delete project'),
        ]),
        h('input', { type: 'password', 'data-agent-secret': '', value: 'top-secret-123', 'aria-label': 'Token' }),
      ],
    })

    // Bridge 必须在 mount 之前创建
    const agent = createEvokeAgent({ allow: (step: { confirm?: string }) => !step.confirm }) as unknown as BridgeAgent
    app.mount(host)

    try {
      const snap = JSON.stringify(await agent.snapshot({}))
      expect(snap).toContain('Project name')
      expect(snap).not.toContain('top-secret-123')

      // 未授权（allow 返回 false）时，带 confirm 标记的删除按钮不应触发点击副作用
      const result = await agent.act({
        steps: [{ ref: 'Delete project', action: 'press' }],
      })
      expect((result as { ok: boolean }).ok).toBe(false)

      // 修改 input：走 model 路径并触发受控 v-model 更新
      const setRes = await agent.act({
        steps: [{ ref: 'Project name', action: 'setValue', args: ['Atlas'] }],
      })
      expect((setRes as { ok: boolean }).ok).toBe(true)
      expect(projectName.value).toBe('Atlas')
    } finally {
      agent.destroy?.()
      app.unmount()
      host.remove()
    }
  })
})

import { describe, it, expect } from 'vitest'
import { checkVueSource, loadContract } from '../scripts/spec/lib.mjs'

/**
 * hand-rolled 规则 —— 页面写了 eb-* 内部类名，模板里却没有对应组件。
 *
 * 这是「组件库有能力却被绕开」最直接的证据：上一轮删掉的手写头像组就是
 * <span class="eb-avatar-group"> 冒充 EbAvatarGroup，再用手写 CSS 压过组件样式。
 * 规则的价值不在拦样式复用，而在逼出「为什么不用组件」这个决定。
 */

const { registry } = loadContract()

const findingsFor = (source) => checkVueSource('probe.vue', source, registry).filter((f) => f.rule === 'hand-rolled')

describe('hand-rolled —— 手写组件类名', () => {
  it('手写 eb-avatar-group 但没用 EbAvatarGroup 时点名', () => {
    const findings = findingsFor(`
<template>
  <span class="eb-avatar-group" aria-label="团队">
    <eb-avatar v-for="o in owners" :key="o">{{ o }}</eb-avatar>
  </span>
</template>
`)
    expect(findings).toHaveLength(1)
    expect(findings[0].message).toContain('eb-avatar-group')
    expect(findings[0].message).toContain('EbAvatarGroup')
    expect(findings[0].severity).toBe('warning')
  })

  it('真正用了组件时不报，即便同时写了自定义修饰类', () => {
    const findings = findingsFor(`
<template>
  <eb-avatar-group class="eb-avatar-group--compact">
    <eb-avatar>林</eb-avatar>
  </eb-avatar-group>
</template>
`)
    expect(findings).toHaveLength(0)
  })

  it('类名前缀与组件 id 不同名时也能归属（eb-workspace → EbDataWorkspace）', () => {
    const findings = findingsFor(`
<template>
  <div class="eb-workspace__widgets">手写的挂件区</div>
</template>
<style scoped>
.eb-workspace__content { padding: 16px; }
</style>
`)
    expect(findings).toHaveLength(1)
    expect(findings[0].message).toContain('eb-workspace')
    expect(findings[0].message).toContain('EbDataWorkspace')
  })

  it('BEM 子块按前缀归属，同一组件只报一次', () => {
    const findings = findingsFor(`
<template>
  <div class="eb-widget__value eb-widget__label">数值</div>
</template>
<style scoped>
.eb-widget__value { font-size: 20px; }
</style>
`)
    expect(findings).toHaveLength(1)
    expect(findings[0].message).toContain('EbWidget')
  })

  it('不属于任何组件的 eb- 类名不报', () => {
    const findings = findingsFor(`
<template>
  <div class="eb-demo-strip">演示用类名</div>
</template>
<style scoped>
.eb-demo-strip { height: 8px; }
</style>
`)
    expect(findings).toHaveLength(0)
  })

  it('提示里给出可直接照抄的标签名', () => {
    const findings = findingsFor(`
<template>
  <div class="eb-section-card"></div>
</template>
`)
    expect(findings[0].hint).toContain('<eb-section-card>')
  })
})

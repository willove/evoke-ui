import { describe, it, expect } from 'vitest'
import { checkVueSource, loadContract } from '../scripts/spec/lib.mjs'

/**
 * flush-table 规则 —— 页面自写「内距归零」的容器里放表格时点名。
 *
 * 表格首列只有单元格自带的 8px，容器内距一归零就贴着容器壁，与容器标题
 * 差出一截。框架已为 EbSectionCard padding=false 与 workspace 主体自动补
 * --eb-table-edge-pad，这条规则负责「自写面板」这条漏网路径。
 */

const { registry } = loadContract()

const page = ({ cls = 'demo-panel', rule = 'padding: 0;', inner = '<eb-data-table :data="rows" />' }) => `
<template>
  <div class="${cls}">
    <h3 class="demo-title">商品类目</h3>
    ${inner}
  </div>
</template>
<script setup>
const rows = []
</script>
<style scoped>
.${cls} {
  ${rule}
  background: var(--eb-surface);
}
</style>`

const flushFindings = (source) =>
  checkVueSource('fixture.vue', source, registry).filter((finding) => finding.rule === 'flush-table')

describe('flush-table：通栏容器里的表格', () => {
  it('内距归零且直接放表格时命中', () => {
    expect(flushFindings(page({}))).toHaveLength(1)
  })

  it('内距归零但没有表格时不命中', () => {
    expect(flushFindings(page({ inner: '<p>只有文字</p>' }))).toHaveLength(0)
  })

  it('水平仍有内距（padding: 0 var(--x)）不算通栏', () => {
    expect(flushFindings(page({ rule: 'padding: 0 var(--eb-space-4);' }))).toHaveLength(0)
  })

  it('类名自带 flush 语义时即使没写 padding 也提示', () => {
    expect(flushFindings(page({ cls: 'demo-panel--flush', rule: 'padding: var(--eb-space-4);' }))).toHaveLength(1)
  })

  it('表格在容器的嵌套层里同样命中（按元素范围判断，不只认直接子级）', () => {
    const source = page({ inner: '<div class="demo-body"><eb-data-table :data="rows" /></div>' })
    expect(flushFindings(source)).toHaveLength(1)
  })

  it('EbSectionCard 的 padding=false 是认可写法，不提示（框架自动补边缘内距）', () => {
    const source = `
<template>
  <eb-section-card :padding="false" class="flush-card">
    <eb-data-table :data="rows" />
  </eb-section-card>
</template>
<script setup>
const rows = []
</script>
<style scoped>
.flush-card {
  padding: 0;
  min-height: 320px;
}
</style>`
    expect(flushFindings(source)).toHaveLength(0)
  })

  it('容器自闭合或未闭合时不误报', () => {
    const source = `
<template>
  <div class="demo-panel" />
  <span class="demo-panel"></span>
</template>
<style scoped>
.demo-panel { padding: 0; }
</style>`
    expect(flushFindings(source)).toHaveLength(0)
  })
})

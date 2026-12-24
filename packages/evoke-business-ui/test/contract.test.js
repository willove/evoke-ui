import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { compileScript, compileTemplate, parse } from '@vue/compiler-sfc'
import { describe, expect, it } from 'vitest'
import {
  checkVueSource,
  loadContract,
  PKG_ROOT,
  renderRecipeMarkdown,
  renderRegistryMarkdown,
  REPO_ROOT,
  validateContract,
} from '../scripts/spec/lib.mjs'

const clone = (value) => JSON.parse(JSON.stringify(value))

describe('设计契约 — 注册表与配方', () => {
  it('仓库内的注册表、配方、源码与令牌一致', () => {
    const contract = loadContract()
    const result = validateContract(contract)
    expect(result.errors).toEqual([])
    expect(result.stats.components).toBeGreaterThanOrEqual(10)
    expect(result.stats.recipes).toBeGreaterThanOrEqual(1)
  })

  it('引用未定义令牌会失败', () => {
    const contract = loadContract()
    const registry = clone(contract.registry)
    registry.components[0].tokens.push('--eb-not-defined')
    const result = validateContract({ ...contract, registry })
    expect(result.errors.some((error) => error.includes('未定义令牌'))).toBe(true)
  })

  it('配方引用未登记组件会失败', () => {
    const contract = loadContract()
    const recipes = clone(contract.recipes)
    recipes[0].components.push({ id: 'ghost-component', role: '不存在' })
    const result = validateContract({ ...contract, recipes })
    expect(result.errors.some((error) => error.includes('未登记组件'))).toBe(true)
  })

  it('配方缺少必需状态会失败', () => {
    const contract = loadContract()
    const recipes = clone(contract.recipes)
    recipes[0].stateMatrix = recipes[0].stateMatrix.filter((entry) => entry.state !== 'error')
    const result = validateContract({ ...contract, recipes })
    expect(result.errors.some((error) => error.includes('缺少必需状态：error'))).toBe(true)
  })

  it('注册表与配方文档包含关键契约', () => {
    const contract = loadContract()
    const registryDoc = renderRegistryMarkdown(contract.registry)
    // recipes 数组按目录名字母序读入，配方越加越多，[0] 不再是订单审批——按 id 取
    const orderApproval = contract.recipes.find((r) => r.id === 'order-approval')
    expect(orderApproval, 'contracts/recipes/ 里应有 order-approval.json').toBeTruthy()
    const recipeDoc = renderRecipeMarkdown(orderApproval, contract.registry)
    expect(registryDoc).toContain('EbDataWorkspace')
    expect(registryDoc).toContain('--eb-inspector-w')
    expect(recipeDoc).toContain('订单审批工作台')
    expect(recipeDoc).toContain('状态矩阵')
    expect(recipeDoc).toContain('pnpm spec:check')
    // 页面级配方要在文档里给出可复制骨架的路径
    expect(recipeDoc).toContain('contracts/skeletons/order-approval.vue')
  })

  it('页面级配方都给了骨架，骨架能编译且自己过页面规则', () => {
    const contract = loadContract()
    const pageRecipes = contract.recipes.filter((recipe) =>
      recipe.structure.some((entry) => entry.component === 'data-workspace'),
    )
    expect(pageRecipes.length).toBeGreaterThanOrEqual(3)
    for (const recipe of pageRecipes) {
      expect(recipe.skeleton, recipe.id).toBeTruthy()
      const file = resolve(REPO_ROOT, recipe.skeleton)
      expect(existsSync(file), recipe.skeleton).toBe(true)
      const source = readFileSync(file, 'utf8')
      const { descriptor, errors } = parse(source, { filename: file })
      expect(errors, recipe.id).toEqual([])
      expect(() => compileScript(descriptor, { id: recipe.id }), recipe.id).not.toThrow()
      expect(compileTemplate({ source: descriptor.template.content, filename: file, id: recipe.id }).errors, recipe.id).toEqual([])
      const findings = checkVueSource(file, source, contract.registry)
      expect(findings.filter((finding) => finding.severity === 'error'), recipe.id).toEqual([])
    }
  })

  it('页面级配方漏给骨架时契约失败', () => {
    const contract = loadContract()
    const recipes = clone(contract.recipes)
    const target = recipes.find((recipe) => recipe.id === 'workspace-list')
    delete target.skeleton
    const result = validateContract({ ...contract, recipes })
    expect(result.errors.some((error) => error.includes('必须提供 skeleton'))).toBe(true)
  })
})

describe('设计契约 — 生成后静态检查', () => {
  const { registry } = loadContract()

  it('真实订单审批参考页无 error', () => {
    const file = resolve(REPO_ROOT, 'examples/ebui-example-approval/src/pages/app/OrderApprovalPage.vue')
    const findings = checkVueSource(file, readFileSync(file, 'utf8'), registry)
    expect(findings.filter((finding) => finding.severity === 'error')).toEqual([])
  })

  it('扫描范围覆盖整个根模板，嵌套 <template #slot> 之后的违规同样会被抓到', () => {
    const source = `
<template>
  <eb-data-workspace :state="state" @retry="retry">
    <template #views><eb-segmented /></template>
    <eb-ghost-widget />
    <button class="demo-icon-btn"><eb-icon name="more" /></button>
  </eb-data-workspace>
</template>
<script setup>
const state = 'default'
</script>`
    const findings = checkVueSource('fixture.vue', source, registry)
    const rules = new Set(findings.map((finding) => finding.rule))
    expect(rules.has('unknown-component')).toBe(true)
    expect(rules.has('icon-button-name')).toBe(true)
  })

  it('主操作计数：对话框内的不计，超过三处提示，写明 primary-audit 后不再提示', () => {
    const page = (lead) => `
<template>
  ${lead}
  <eb-button type="primary">新建</eb-button>
  <template #inspector-footer><eb-button type="primary">通过</eb-button></template>
  <template #selection-actions><eb-button type="primary">批量通过</eb-button></template>
  <template #empty><eb-button type="primary">空态新建</eb-button></template>
  <eb-dialog><eb-button type="primary">提交</eb-button></eb-dialog>
</template>`
    const count = (source) => checkVueSource('fixture.vue', source, registry).filter((finding) => finding.rule === 'primary-actions')
    expect(count(page(''))).toHaveLength(1)
    expect(count(page('<!-- primary-audit: 分属不同上下文，任意一屏不超过 2 个 -->'))).toHaveLength(0)
  })

  it('组件经 var() 消费的公开变量视为已定义令牌', () => {
    const { definedTokens } = loadContract()
    expect(definedTokens.has('--eb-table-font-size')).toBe(true)
    expect(definedTokens.has('--eb-not-defined')).toBe(false)
  })

  it('拦截未登记组件、私有 DOM、硬编码颜色、无名称图标按钮和状态缺失', () => {
    const source = `
<template>
  <eb-data-workspace :state="state">
    <eb-ghost-widget />
    <button class="demo-icon-btn"><eb-icon name="more" /></button>
  </eb-data-workspace>
</template>
<style scoped>
.demo-page { color: #ff0000; }
.demo-table :deep(.eb-table__row) { transition: all .2s; }
</style>`
    const findings = checkVueSource('fixture.vue', source, registry)
    const rules = new Set(findings.map((finding) => finding.rule))
    expect(rules.has('unknown-component')).toBe(true)
    expect(rules.has('private-dom')).toBe(true)
    expect(rules.has('hardcoded-color')).toBe(true)
    expect(rules.has('icon-button-name')).toBe(true)
    expect(rules.has('transition-all')).toBe(true)
    expect(rules.has('workspace-state')).toBe(true)
  })

  it('拦截页面私写像素宽度和 !important', () => {
    const source = `
<template><div class="demo-page">页面</div></template>
<style scoped>
.demo-page { max-width: 960px; }
.demo-page__title { color: var(--eb-text) !important; }
</style>`
    const findings = checkVueSource('fixture.vue', source, registry)
    const rules = new Set(findings.map((finding) => finding.rule))
    expect(rules.has('private-max-width')).toBe(true)
    expect(rules.has('important')).toBe(true)
  })

  it('结构类反模式：渐变、原生控件、内联颜色、卡片嵌套、零组件', () => {
    const page = (body, style = '') => `<template>\n${body}\n</template>\n<style scoped>\n${style}\n</style>`
    const findingsOf = (source) => checkVueSource('fixture.vue', source, registry)

    expect(findingsOf(page('<div class="p" />', '.p { background: linear-gradient(var(--eb-surface), var(--eb-page)); }')).some((f) => f.rule === 'gradient')).toBe(true)
    expect(findingsOf(page('<input v-model="keyword" />')).some((f) => f.rule === 'raw-control')).toBe(true)
    expect(findingsOf(page('<select><option>a</option></select>')).some((f) => f.rule === 'raw-control')).toBe(true)
    expect(findingsOf(page('<div :style="{ color: \'#f00\' }" />')).some((f) => f.rule === 'inline-color')).toBe(true)
    expect(findingsOf(page('<eb-widget title="卡"><eb-board-card title="卡中卡" /></eb-widget>')).some((f) => f.rule === 'nested-card')).toBe(true)

    // 零组件：有数据渲染就够判定，不用等到几十行
    const zero = findingsOf(page('<div v-for="row in rows" :key="row.id">{{ row.name }}</div>'))
    expect(zero.some((finding) => finding.rule === 'no-component')).toBe(true)
    // 用了组件就闭嘴
    expect(findingsOf(page('<eb-tag>{{ row.name }}</eb-tag>')).some((finding) => finding.rule === 'no-component')).toBe(false)
  })

  it('三列以上的固定网格提示等大卡片阵列，只给警告', () => {    const source = `<template>\n<eb-tag>a</eb-tag>\n</template>\n<style scoped>\n.grid { grid-template-columns: repeat(4, minmax(0, 1fr)); }\n.two { grid-template-columns: repeat(2, minmax(0, 1fr)); }\n</style>`
    const grid = checkVueSource('fixture.vue', source, registry).filter((finding) => finding.rule === 'card-grid')
    expect(grid).toHaveLength(1)
    expect(grid[0].severity).toBe('warning')
    expect(grid[0].message).toContain('4 列')
  })

  it('页面不用 EbAlert 做横贯提示，对话框里的 Alert 不算', () => {
    const source = `<template>\n<eb-alert title="注意" />\n<eb-dialog><eb-alert title="确认删除" /></eb-dialog>\n</template>`
    const found = checkVueSource('fixture.vue', source, registry).filter((finding) => finding.rule === 'page-alert')
    expect(found).toHaveLength(1)
    expect(found[0].severity).toBe('warning')
    expect(found[0].hint).toContain('Alert 只用在对话框里')
  })

  it('工作区页面必须声明配方，声明的配方要在 recipes 里，结构组件要真的出现', () => {
    const page = (lead, inner = '') => `
<template>
  ${lead}
  <eb-data-workspace :state="state" @retry="load">${inner}</eb-data-workspace>
</template>
<script setup>
const state = 'default'
</script>`
    const declared = (lead, inner) =>
      checkVueSource('fixture.vue', page(lead, inner), registry).filter((finding) => finding.rule === 'recipe-declared')

    expect(declared('')).toHaveLength(1)
    expect(declared('')[0].message).toContain('没有声明所用配方')

    expect(declared('<!-- recipe: ghost-page -->')).toHaveLength(1)
    expect(declared('<!-- recipe: ghost-page -->')[0].message).toContain('不存在的配方')

    // workspace-list 的 widget 已放宽为可选：组件级要求（去重后只有 data-workspace）不再缺 widget
    const missing = declared('<!-- recipe: workspace-list -->')
    expect(missing).toHaveLength(0)

    // 仍必需 widget/chart 的 dashboard-overview 缺这两个组件时照常报告
    const pageDash = `<template>\n<!-- recipe: dashboard-overview -->\n<eb-data-workspace :state="state" @retry="load" />\n</template>\n<script setup>const state = 'default'</script>`
    const dashMissing = checkVueSource('fixture.vue', pageDash, registry).filter((finding) => finding.rule === 'recipe-declared')
    expect(dashMissing.length).toBeGreaterThanOrEqual(1)
    expect(dashMissing.some((finding) => finding.message.includes('EbWidget'))).toBe(true)
    expect(dashMissing.every((finding) => finding.message.includes('没有出现在模板里'))).toBe(true)
  })

  it('Pug 模板给出明确不支持提示，不再误报 no-component 或缺失组件', () => {
    const source = `<template lang="pug">
  //- recipe: workspace-list
  div.page
    div(v-for='row in rows') {{ row.name }}
</template>`
    const findings = checkVueSource('fixture.vue', source, registry)
    expect(findings.some((finding) => finding.rule === 'pug-template' && finding.severity === 'error')).toBe(true)
    expect(findings.some((finding) => finding.rule === 'no-component')).toBe(false)
  })
})

describe('设计契约 — 刻度闭合', () => {
  const { registry, scale } = loadContract()
  const check = (css) =>
    checkVueSource('fixture.vue', `<template><div class="p">x</div></template>\n<style scoped>\n${css}\n</style>`, registry)
  const offScale = (css) => check(css).filter((finding) => finding.rule === 'off-scale')

  it('scale.json 的刻度值从令牌展开，不手写数字', () => {
    for (const id of ['space', 'font', 'radius', 'size']) {
      expect(scale.groups[id].values.length, id).toBeGreaterThan(0)
    }
    // 间距档位来自 --eb-space-*，字号来自五档，圆角来自四档
    expect(scale.groups.space.values).toEqual(expect.arrayContaining([4, 8, 12, 16, 20, 24, 32]))
    expect(scale.groups.font.values).toEqual(expect.arrayContaining([11, 12, 13, 21, 24]))
    expect(scale.groups.radius.values).toEqual(expect.arrayContaining([4, 6, 8, 12]))
    // v4 的组合参数已上提为令牌
    expect(scale.groups.size.values).toEqual(expect.arrayContaining([16, 24, 72, 152, 240, 360]))
  })

  it('刻度外的间距、字号、圆角、尺寸都报 error', () => {
    expect(offScale('.p { padding: 10px; }')).toHaveLength(1)
    expect(offScale('.p { gap: 7px; }')).toHaveLength(1)
    expect(offScale('.p { margin-bottom: 14px; }')).toHaveLength(1)
    expect(offScale('.p { font-size: 15px; }')).toHaveLength(1)
    expect(offScale('.p { border-radius: 16px; }')).toHaveLength(1)
    expect(offScale('.p { height: 150px; }')).toHaveLength(1)
  })

  it('刻度内与 4px 基线以内的值不报', () => {
    expect(offScale('.p { padding: 12px; margin: 0; gap: 24px; }')).toHaveLength(0)
    expect(offScale('.p { font-size: var(--eb-font-body); }')).toHaveLength(0)
    expect(offScale('.p { height: 148px; width: 40px; }')).toHaveLength(0)
    expect(offScale('.p { border: 1px solid var(--eb-border); }')).toHaveLength(0)
  })

  it('简写里混一个合法令牌，剩下的裸数字照旧要过刻度', () => {
    const findings = offScale('.p { gap: 10px var(--eb-space-3); }')
    expect(findings).toHaveLength(1)
    expect(findings[0].message).toContain('10px')
  })

  it('calc 与 min/max 的结果不是字面值，整条跳过', () => {
    expect(offScale('.p { width: calc(100% - 13px); }')).toHaveLength(0)
    expect(offScale('.p { width: min(100%, 355px); }')).toHaveLength(0)
  })

  it('几何微调可标注豁免，降级为 warning 并保留理由', () => {
    const findings = offScale('.p { gap: 3px; /* scale-audit: 柱状图的柱间距，属图形几何 */ }')
    expect(findings).toHaveLength(1)
    expect(findings[0].severity).toBe('warning')
    expect(findings[0].message).toContain('柱状图的柱间距')

    // 没有理由或理由太短不算豁免
    expect(offScale('.p { gap: 3px; /* scale-audit: */ }')[0].severity).toBe('error')
    expect(offScale('.p { gap: 3px; /* scale-audit: 嗯 */ }')[0].severity).toBe('error')
  })

  it('scale.json 的令牌前缀没命中任何令牌时契约失败，避免刻度静默放宽', () => {
    const contract = loadContract()
    const broken = clone(contract.scale)
    broken.groups.space.tokens = ['--eb-space-typo-']
    const result = validateContract({ ...contract, scale: broken })
    expect(result.errors.some((error) => error.includes('未命中任何已定义令牌'))).toBe(true)
  })

  it('AI 典型漂移页：颜色与刻度都要拦住，不能只报颜色', () => {
    // fixtures/ai-drift.vue 是一页「零组件自绘 + 渐变 hero + 卡片阵列 + 随手像素」的产物，
    // 2026-12 实测旧规则只报 15 条 hardcoded-color、结构类 0 命中；刻度闭合后这两类都要命中
    const file = resolve(PKG_ROOT, 'test/fixtures/ai-drift.vue')
    const findings = checkVueSource(file, readFileSync(file, 'utf8'), registry)
    const errors = findings.filter((finding) => finding.severity === 'error')
    const rules = new Set(errors.map((finding) => finding.rule))
    expect(rules.has('off-scale')).toBe(true)
    expect(rules.has('hardcoded-color')).toBe(true)
    // 间距 18/26、padding 15、gap 7、字号 28/15、圆角 16、高度 38 全在刻度外
    expect(errors.filter((finding) => finding.rule === 'off-scale').length).toBeGreaterThanOrEqual(8)
  })
})

describe('设计契约 — 对旧组件的默认外观映射', () => {
  const read = (file) => readFileSync(resolve(REPO_ROOT, 'packages/evoke-business-ui/src', file), 'utf8')
  // 去注释后按「选择器 { 声明 }」拆开；@media 外壳会被拆成一条空规则，不影响判断
  const rules = (css) =>
    [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)]
      .map((m) => ({ selectors: m[1].split(',').map((s) => s.trim()).filter(Boolean), body: m[2] }))
      .filter((rule) => rule.body.trim())
  const scoped = (rule) => rule.selectors.every((s) => /^html:root(?![\w-])/.test(s))

  it('appearance.css 的每条规则都挂在 html:root 下（旧主题层已下线，前缀只为保持权重）', () => {
    const unscoped = rules(read('styles/appearance.css')).filter((rule) => !scoped(rule))
    expect(unscoped.map((rule) => rule.selectors.join(', '))).toEqual([])
  })

  it('基础令牌映射集中在 styles/tokens.css 的 html:root 块，组件样式不再承担映射', () => {
    // 旧主题下线后，「每条映射都必须能退回旧版」这个断言失去对象：
    // 现在要守的是相反的事——映射只有一处，不散回组件样式里。
    const mapped = rules(read('styles/tokens.css')).filter(
      (rule) => scoped(rule) && /--eb-[\w-]+\s*:/.test(rule.body),
    )
    expect(mapped.length).toBeGreaterThan(0)
    for (const component of ['app-shell', 'data-workspace', 'inspector', 'widget']) {
      expect(read(`components/${component}/style.css`), component).not.toMatch(/^html:root\s*\{/m)
    }
  })

  it('映射覆盖字号、圆角、阴影、时长、控件高度、焦点环与壳的令牌', () => {
    // 取值可能落在 variables.css 的 :root，也可能在 tokens.css 的映射块；
    // 只认「声明存在」，不要求同一块里重复一遍——重复写成 `--x: var(--x)` 反而会把令牌算成空值。
    const names = new Set()
    for (const file of ['variables.css', 'tokens.css']) {
      for (const rule of rules(read(`styles/${file}`))) {
        if (rule.selectors.some((s) => s.includes('dark') || s.includes('density'))) continue
        for (const m of rule.body.matchAll(/(--eb-[\w-]+)\s*:/g)) names.add(m[1])
      }
    }
    // 映射块单独留一份：控件高度只有 default/large 两档映射，small 是 variables 里的尺寸档，不该出现在映射里
    const mapping = rules(read('styles/tokens.css')).find(
      (rule) => rule.selectors.includes('html:root') && !rule.selectors.some((s) => s.includes('dark')),
    )
    const mappingNames = new Set([...mapping.body.matchAll(/(--eb-[\w-]+)\s*:/g)].map((m) => m[1]))
    for (const name of [
      '--eb-font-size-xs', '--eb-font-size-sm', '--eb-font-size-base', '--eb-font-size-lg',
      '--eb-radius-sm', '--eb-radius-md', '--eb-radius-lg', '--eb-radius-xl',
      '--eb-shadow-1', '--eb-shadow-2', '--eb-shadow-3', '--eb-shadow-4', '--eb-shadow-5',
      '--eb-box-shadow', '--eb-box-shadow-light', '--eb-box-shadow-dark',
      '--eb-duration-base', '--eb-duration-slow',
      '--eb-component-size', '--eb-component-size-large',
      '--eb-focus-ring',
      '--eb-sidebar-width', '--eb-header-height', '--eb-sidebar-bg', '--eb-sidebar-active-bg', '--eb-sidebar-border',
      '--eb-header-bg', '--eb-header-border',
    ]) {
      expect(names.has(name), name).toBe(true)
    }
    expect(mappingNames.has('--eb-component-size-small')).toBe(false)
  })

  it('三种密度都有默认外观的控件高度档位', () => {
    const css = read('styles/tokens.css')
    expect(css).toMatch(/html\[data-eb-density='compact'\]\s*\{[^}]*--eb-control-h:\s*30px/)
    expect(css).toMatch(/html\:root\[data-eb-density='compact'\]\s*\{[^}]*--eb-component-size-large:\s*32px/)
    expect(css).toMatch(/html\:root\[data-eb-density='loose'\]\s*\{[^}]*--eb-component-size:\s*36px[^}]*--eb-component-size-large:\s*40px/)
  })

  it('应用壳样式不再承担全局映射，映射只写在 styles 里', () => {
    expect(read('components/app-shell/style.css')).not.toMatch(/^html\:root/m)
  })

  it('表单控件的大号字号走令牌，不再写死 14px', () => {
    for (const file of ['components/input/style.css', 'components/select/style.css', 'components/date-picker/style.css']) {
      expect(read(file), file).not.toMatch(/font-size:\s*14px/)
    }
    expect(read('components/input/style.css')).toMatch(/\.eb-input--large[^{]*\{[^}]*font-size:\s*var\(--eb-font-size-base\)/)
    expect(read('components/select/style.css')).toMatch(/\.eb-select--large[^{]*\{[^}]*font-size:\s*var\(--eb-font-size-base\)/)
  })

  it('选择器与浮层组件不再写死字号，过渡不写 all（两种外观下结果相同的修正）', () => {
    for (const file of [
      'components/date-picker/style.css',
      'components/date-picker/time-panel.css',
      'components/time-picker/style.css',
      'components/tree/style.css',
      'components/image-viewer/style.css',
    ]) {
      expect(read(file), file).not.toMatch(/font-size:\s*\d+px/)
    }
    for (const file of ['components/calendar/style.css', 'components/transfer/style.css']) {
      expect(read(file), file).not.toMatch(/transition:\s*all\b/)
    }
  })

  it('第二批的默认外观规则覆盖日历、日期时间编辑器、颜色选择器、上传、穿梭框与滑块', () => {
    const selectors = rules(read('styles/appearance.css')).flatMap((rule) => rule.selectors)
    for (const selector of [
      '.eb-calendar__nav-btn:hover:not(:disabled)',
      '.eb-calendar__year-month:hover',
      '.eb-date-editor.eb-date-editor .eb-input__wrapper:hover:not(.is-focus):not(.is-active):not(.is-disabled)',
      '.eb-color-picker.eb-color-picker:not(.is-disabled) .eb-color-picker__trigger:hover:not(:focus-visible)',
      '.eb-color-dropdown.eb-color-dropdown .eb-color-predefine__color-selector:hover',
      '.eb-upload.eb-upload .eb-upload--text:not(:has(> .eb-button)):not(.is-disabled):hover',
      '.eb-upload.eb-upload .eb-upload--picture-card:not(.is-disabled):hover',
      '.eb-transfer.eb-transfer .eb-transfer__btn:hover:not(.is-disabled):not(:disabled)',
      '.eb-slider.eb-slider .eb-slider__button-wrapper:hover:not(.is-dragging):not(:focus-visible) .eb-slider__button',
    ]) {
      expect(selectors.includes(`html:root ${selector}`), selector).toBe(true)
    }
  })

  it('日期面板的样式作用域同时覆盖桌面浮层与移动端底部面板', () => {
    expect(read('components/date-picker/index.vue')).toMatch(/class="eb-picker__sheet-panel eb-picker__popper"/)
    // 底部面板借用了浮层的容器类，要把浮层自己的定位、边框与投影去掉
    const reset = rules(read('components/date-picker/style.css')).find((rule) =>
      rule.selectors.includes('.eb-picker__sheet-panel.eb-picker__popper.eb-picker__popper')
    )
    expect(reset?.body).toMatch(/position:\s*static/)
    expect(reset?.body).toMatch(/box-shadow:\s*none/)
  })

  it('第三批的默认外观规则覆盖评分、分隔面板、链接、排版复制按钮与 JSON 查看器', () => {
    const ngRules = rules(read('styles/appearance.css'))
    // 同一选择器出现多条时全部拼起来断言，免得后一条把前一条盖掉而测试照样通过
    const bodyOf = (selector) =>
      ngRules
        .filter((rule) => rule.selectors.includes(`html:root ${selector}`))
        .map((rule) => rule.body)
        .join('\n')
    expect(bodyOf('.eb-rate.eb-rate:not(.is-disabled):not(.is-readonly) .eb-rate__item:hover .eb-rate__icon--active')).toMatch(/transform:\s*none/)
    expect(bodyOf('.eb-splitter__bar.is-draggable:hover:not(.is-dragging)')).toMatch(/background:\s*var\(--eb-border-hover\)/)
    expect(bodyOf('.eb-splitter__bar-btn:hover')).toMatch(/color:\s*var\(--eb-text\)/)
    expect(bodyOf('.eb-splitter__bar-btn:hover')).toMatch(/background:\s*var\(--eb-surface-hover\)/)
    for (const type of ['primary', 'success', 'warning', 'danger']) {
      expect(bodyOf(`.eb-link.eb-link.eb-link--${type}:hover`), type).toContain(`color: var(--eb-color-${type}-dark-2)`)
    }
    for (const selector of ['.eb-typography__copy:hover', '.eb-json-viewer__btn:hover']) {
      expect(bodyOf(selector), selector).toMatch(/color:\s*var\(--eb-text\)/)
      expect(bodyOf(selector), selector).toMatch(/background-color:\s*var\(--eb-surface-hover\)/)
    }
  })

  it('数据展示组件的数值与说明文字走字号令牌，过渡不写 all（两种外观下结果相同的修正）', () => {
    const bodyOf = (file, selector) => rules(read(file)).find((rule) => rule.selectors.includes(selector))?.body
    // xl 与 md 两档在默认外观下没有重映射，换成别的档位会让数值在默认外观下变小
    expect(bodyOf('components/statistic/style.css', '.eb-statistic__value')).toMatch(/font-size:\s*var\(--eb-font-size-xl\)/)
    expect(bodyOf('components/countdown/style.css', '.eb-countdown__value')).toMatch(/font-size:\s*var\(--eb-font-size-xl\)/)
    expect(bodyOf('components/spin/style.css', '.eb-spin__spinner--small ~ .eb-spin__description')).toMatch(/font-size:\s*var\(--eb-font-size-xs\)/)
    expect(bodyOf('components/spin/style.css', '.eb-spin__spinner--large ~ .eb-spin__description')).toMatch(/font-size:\s*var\(--eb-font-size-md\)/)
    for (const file of ['components/statistic/style.css', 'components/countdown/style.css', 'components/spin/style.css']) {
      expect(read(file), file).not.toMatch(/font-size:\s*\d+px/)
    }
    for (const file of [
      'components/steps/style.css',
      'components/timeline/style.css',
      'components/stat-card/style.css',
      'components/splitter/style.css',
    ]) {
      expect(read(file), file).not.toMatch(/transition:\s*all\b/)
    }
    // 状态切换时实际会变的属性都要留在过渡列表里，漏掉一项就会从渐变变成跳变。
    // 按逗号拆开后比第一项：直接用 \bcolor\b 会命中 background-color，漏了 color 也照样通过
    const transitionProps = (file, selector) =>
      (bodyOf(file, selector)?.match(/transition:([^;]*)/)?.[1] ?? '')
        .split(',')
        .map((part) => part.trim().split(/\s+/)[0])
    // 圆点的尺寸与描边宽度来自随属性变化的自定义属性，这几项要留在过渡列表里
    expect(transitionProps('components/timeline/style.css', '.eb-timeline-item__dot')).toEqual(
      expect.arrayContaining(['width', 'height', 'border-width', 'border-color', 'background-color', 'color']),
    )
    expect(transitionProps('components/steps/style.css', '.eb-step.eb-step .eb-step__icon')).toEqual(
      expect.arrayContaining(['background-color', 'border-color', 'color']),
    )
    expect(transitionProps('components/stat-card/style.css', '.eb-stat-card')).toEqual(
      expect.arrayContaining(['background-color', 'border-color']),
    )
    expect(transitionProps('components/splitter/style.css', '.eb-splitter__bar-btn')).toEqual(
      expect.arrayContaining(['background-color', 'color']),
    )
  })

  it('默认外观圆角三档：标签 4、控件 6、面板 8；紧凑档面板收到 6', () => {
    const css = read('styles/tokens.css')
    // 默认外观自有变量定义在 :root，基础令牌的映射写在 html:root 上，两处合起来查
    const roots = rules(css).filter((rule) => rule.selectors.every((s) => s === 'html:root' || s === ':root'))
    const value = (name) => roots.map((rule) => rule.body.match(new RegExp(`${name}:\\s*([^;]+);`))?.[1]).find(Boolean)?.trim()
    expect(value('--eb-radius-mini')).toBe('4px')
    expect(value('--eb-radius-small')).toBe('4px')
    expect(value('--eb-radius-control')).toBe('6px')
    expect(value('--eb-radius-panel')).toBe('8px')
    expect(value('--eb-radius-shell')).toBe('0px')
    // 基础圆角令牌随三档走：旧的 xs 不再被映射到别处
    expect(value('--eb-radius-sm')).toBe('var(--eb-radius-small)')
    expect(value('--eb-radius-md')).toBe('var(--eb-radius-control)')
    expect(value('--eb-radius-lg')).toBe('var(--eb-radius-panel)')
    expect(value('--eb-radius-xl')).toBe('var(--eb-radius-panel)')
    // 紧凑密度下面板再收一档；这条写在密度块里，旧主题不消费默认外观自有变量，不受影响
    const compact = rules(css).find((rule) => rule.selectors.includes("html[data-eb-density='compact']"))?.body ?? ''
    expect(compact).toMatch(/--eb-radius-panel:\s*6px/)
  })

  it('线：同一个组件内部的部件之间不画线', () => {
    // 同一选择器出现多条时全部拼起来断言（前几批也给这些选择器写过规则）
    const ngRules = rules(read('styles/appearance.css'))
    const bodyOf = (selector) =>
      ngRules
        .filter((rule) => rule.selectors.includes(`html:root ${selector}`))
        .map((rule) => rule.body)
        .join('\n')
    const transparent = [
      ['.eb-card.eb-card .eb-card__header', 'border-bottom-color'],
      ['.eb-card.eb-card .eb-card__footer', 'border-top-color'],
      ['.eb-section-card.eb-section-card .eb-section-card__header', 'border-bottom-color'],
      ['.eb-dialog.eb-dialog .eb-dialog__footer', 'border-top-color'],
      ['.eb-overlay .eb-drawer.eb-drawer .eb-drawer__footer', 'border-top-color'],
      ['.eb-tabs.eb-tabs--top.eb-tabs .eb-tabs__nav-wrap::after', 'background-color'],
      ['.eb-tabs.eb-tabs--card.eb-tabs .eb-tabs__nav', 'border-color'],
      ['.eb-tabs.eb-tabs--card.eb-tabs .eb-tabs__item', 'border-color'],
      ['.eb-tabs.eb-tabs--border-card.eb-tabs .eb-tabs__header', 'border-bottom-color'],
      ['.eb-transfer.eb-transfer .eb-transfer-panel__header', 'border-bottom-color'],
      ['.eb-menu.eb-menu.eb-menu--horizontal', 'border-bottom-color'],
      ['.eb-input-number.eb-input-number .eb-input-number__decrease', 'border-right-color'],
      ['.eb-input-number.eb-input-number .eb-input-number__increase', 'border-left-color'],
      ['.eb-command-palette__search', 'border-bottom-color'],
      ['.eb-command-palette__footer', 'border-top-color'],
      ['.eb-picker__popper.eb-picker__popper .eb-picker-panel__sidebar', 'border-right-color'],
      ['.eb-picker__popper.eb-picker__popper .eb-picker-panel__footer', 'border-top-color'],
      ['.eb-time-panel__footer', 'border-top-color'],
      ['.eb-select__popper.eb-select__dropdown .eb-select-dropdown__footer', 'border-top-color'],
      ['.eb-table__filter.eb-table__filter .eb-table__filter-bottom', 'border-top-color'],
      ['.eb-column-settings__head', 'border-bottom-color'],
    ]
    for (const [selector, prop] of transparent) {
      expect(bodyOf(selector), `${selector} { ${prop} }`).toMatch(new RegExp(`${prop}:\\s*transparent`))
    }
    // 卡片风格的选中项改用浅底标出
    expect(bodyOf('.eb-tabs.eb-tabs--card.eb-tabs .eb-tabs__item.is-active')).toMatch(/background-color:\s*var\(--eb-surface-active\)/)
    // 时间滚轮的选中带是一块浅底，不靠上下两条线
    expect(bodyOf('.eb-time-spinner__wrapper::before')).toMatch(/border-color:\s*transparent/)
    expect(bodyOf('.eb-time-spinner__wrapper::before')).toMatch(/background-color:\s*var\(--eb-surface-subtle\)/)
    // 标签：浅底不描边；描边形态与深色实底标签保持原样
    expect(bodyOf('.eb-tag.eb-tag:not(.eb-tag--dark):not(.is-hit)')).toMatch(/--eb-tag-border-color:\s*transparent/)
    // 查询筛选区：用一块浅底承托，不描边
    expect(bodyOf('.eb-search-filter')).toMatch(/border-color:\s*transparent/)
    expect(bodyOf('.eb-search-filter')).toMatch(/background-color:\s*var\(--eb-surface-subtle\)/)
  })

  it('面板与卡片式标签页不叠阴影；侧栏标识不用渐变与内描边；评分悬停不缩放', () => {
    const bodyOf = (file, selector) =>
      rules(read(file))
        .filter((rule) => rule.selectors.includes(selector))
        .map((rule) => rule.body)
        .join('\n')

    // 静止面板靠 1px 描边表达边界，不加卡片投影。
    // 用文件级断言：CSS 解析器在 @media 嵌套处会串块，按选择器取 body 不可靠。
    expect(read('components/inspector/style.css')).not.toMatch(/--eb-shadow-card/)
    expect(read('components/tabs/style.css')).not.toMatch(/box-shadow:\s*var\(--eb-shadow-1\)/)

    // 浮起的面板改为只靠投影：描边让出去，宽度保留
    const docked = read('components/inspector/style.css')
    expect(docked).toMatch(/\.is-docked[\s\S]{0,900}border-color:\s*transparent/)

    // 30px 的品牌标识只用单一强调色：渐变、内描边、超重字重都是多余的装饰
    const mark = bodyOf('components/app-shell/style.css', '.eb-app-shell__mark')
    expect(mark).not.toMatch(/gradient/)
    expect(mark).not.toMatch(/box-shadow/)
    expect(mark).toMatch(/background:\s*var\(--eb-primary\)/)
    expect(mark).toMatch(/font-weight:\s*600/)

    // 评分悬停只变颜色，不放大星标
    expect(read('components/rate/style.css')).not.toMatch(/scale\(1\.06\)/)
  })

  it('表格类主内容只画一层容器框，描边与阴影不叠用', () => {
    const bodyOf = (selector) =>
      rules(read('components/data-workspace/style.css'))
        .filter((rule) => rule.selectors.includes(selector))
        .map((rule) => rule.body)
        .join('\n')
    const framed = bodyOf('.eb-workspace__main.is-framed')
    // 唯一的外框走 container 档：比行线深半档，表格才看得出边界
    expect(framed).toMatch(/border:\s*1px solid var\(--eb-border-container\)/)
    // 有描边就不叠阴影，否则表格看上去浮在纸面上
    expect(framed).not.toMatch(/box-shadow/)
    // 容器层数 ≤ 1：外面已经画了框，里面的表格不再画自己的边框与圆角
    const inner = bodyOf('.eb-workspace__main.is-framed .eb-table.eb-table')
    expect(inner).toMatch(/border:\s*0/)
    expect(inner).toMatch(/border-radius:\s*0/)
  })

  it('线：表格、日历、描述列表只留阅读要用的线；浮层不描边', () => {
    const bodyOf = (selector) =>
      rules(read('styles/appearance.css'))
        .filter((rule) => rule.selectors.includes(`html:root ${selector}`))
        .map((rule) => rule.body)
        .join('\n')
    const transparent = [
      ['.eb-table.eb-table .eb-table__header .eb-table__cell', 'border-bottom-color'],
      ['.eb-calendar__header', 'border-bottom-color'],
      ['.eb-calendar__cell', 'border-right-color'],
      ['.eb-popper', 'border-color'],
      ['.eb-popper.eb-tooltip.is-light', 'border-color'],
      ['.eb-dropdown__popper.eb-dropdown__popper', 'border-color'],
      ['.eb-message-box.eb-message-box', 'border-color'],
      ['.eb-notification.eb-notification', 'border-color'],
      ['.eb-message.eb-message', 'border-color'],
      ['.eb-command-palette__panel', 'border-color'],
      // 这一组此前漏在规则外：浮层同时有可见描边与投影
      ['.eb-autocomplete__menu', 'border-color'],
      ['.eb-cascader__dropdown.eb-cascader__dropdown', 'border-color'],
      ['.eb-picker__popper.eb-picker__popper', 'border-color'],
      ['.eb-time-panel', 'border-color'],
      ['.eb-time-range-picker', 'border-color'],
      ['.eb-mention__panel', 'border-color'],
      ['.eb-select__popper.eb-select__dropdown', 'border-color'],
    ]
    for (const [selector, prop] of transparent) {
      expect(bodyOf(selector), `${selector} { ${prop} }`).toMatch(new RegExp(`${prop}:\\s*transparent`))
    }
    // 表格默认带浅灰外围容器框与面板圆角，border 态列间用极浅竖线。
    // 外框走 container 档（比行线深半档、比控件描边浅），行线走最浅的 border 档——
    // 这样「表格是一块」靠外框、行与行靠留白，线不抢内容。
    expect(bodyOf('.eb-table.eb-table')).toMatch(/border:\s*1px solid var\(--eb-border-container\)/)
    expect(bodyOf('.eb-table.eb-table--border.eb-table .eb-table__body .eb-table__cell:not(:last-child)')).toMatch(/border-right-color:\s*var\(--eb-border\)/)
    // 描述列表兑现 border 语义：border=false 无外框白壳，border=true（is-bordered）才画行线档外框与网格线
    expect(bodyOf('.eb-descriptions.eb-descriptions .eb-descriptions__body')).toMatch(/border-color:\s*transparent/)
    expect(bodyOf('.eb-descriptions.eb-descriptions .eb-descriptions__body')).toMatch(/background-color:\s*transparent/)
    expect(bodyOf('.eb-descriptions.eb-descriptions.is-bordered .eb-descriptions__body')).toMatch(/border:\s*1px solid var\(--eb-border\)/)
    expect(bodyOf('.eb-descriptions.eb-descriptions.is-bordered .eb-descriptions__cell')).toMatch(/border-right:\s*1px solid var\(--eb-border\)/)
    // label 列不铺底色（铺了就得给这一列单独一档线，两件事只能成对出现）
    expect(bodyOf('.eb-descriptions.eb-descriptions.is-bordered .eb-descriptions__label')).toMatch(/background-color:\s*transparent/)
    // 组件自带样式里也不许再写回 --eb-fill-color-light（曾与上一条并存，靠后渲染才盖住）
    expect(read('components/descriptions/style.css')).not.toMatch(/is-bordered[\s\S]{0,200}background-color:\s*var\(--eb-fill-color-light\)/)
    // 表格 border 态：表头有底色，竖线单独一档，否则落在比线更深的底上看不见
    expect(bodyOf('.eb-table.eb-table--border.eb-table .eb-table__header .eb-table__cell:not(:last-child)')).toMatch(
      /border-right-color:\s*var\(--eb-border-on-fill\)/,
    )
    expect(bodyOf('.eb-popper')).toMatch(/--eb-arrow-edge:\s*transparent/)
  })

  it('边界分层：卡片靠浅灰画布明度分层不画外框，挂件保留默认边框，内部嵌套表格与描述列表不叠外框', () => {
    const bodyOf = (selector) =>
      rules(read('styles/appearance.css'))
        .filter((rule) => rule.selectors.includes(`html:root ${selector}`))
        .map((rule) => rule.body)
        .join('\n')
    // 容器外圈默认去描边（含非交互 SectionCard 的 hover 假反馈）
    expect(bodyOf('.eb-card.eb-card')).toMatch(/--eb-card-border-color:\s*transparent/)
    expect(bodyOf('.eb-section-card.eb-section-card')).toMatch(/border-color:\s*transparent/)
    // 容器层数 ≤ 1：外层卡片已是容器，内部表格与描述列表去掉外框、圆角与第二层白底
    for (const sel of ['.eb-card .eb-table.eb-table', '.eb-section-card .eb-table.eb-table', '.eb-widget .eb-table.eb-table']) {
      expect(bodyOf(sel), sel).toMatch(/border-color:\s*transparent/)
      expect(bodyOf(sel), sel).toMatch(/border-radius:\s*0/)
    }
    for (const sel of [
      '.eb-card .eb-descriptions.eb-descriptions .eb-descriptions__body',
      '.eb-section-card .eb-descriptions.eb-descriptions .eb-descriptions__body',
      '.eb-widget .eb-descriptions.eb-descriptions .eb-descriptions__body',
    ]) {
      expect(bodyOf(sel), sel).toMatch(/border-color:\s*transparent/)
      expect(bodyOf(sel), sel).toMatch(/background-color:\s*transparent/)
    }
    // 明度分层前提：浅色画布 --eb-page 与卡片 --eb-surface 不能同为纯白，否则去掉外框后层次消失
    const lightTokens = rules(read('styles/tokens.css')).find((rule) => rule.selectors.includes(':root'))?.body ?? ''
    const pageHex = lightTokens.match(/--eb-page:\s*(#[0-9a-f]{6})/i)?.[1]?.toLowerCase()
    const surfaceHex = lightTokens.match(/--eb-surface:\s*(#[0-9a-f]{6})/i)?.[1]?.toLowerCase()
    expect(pageHex).toBeTruthy()
    expect(surfaceHex).toBe('#ffffff')
    expect(pageHex).not.toBe(surfaceHex)
  })

  it('有底色表面上的线（--eb-border-on-fill）要比那个底色深，浅色暗色都成立', () => {
    // 有底色的表面（表头、选中行、条纹行）如果沿用最浅的 --eb-border(#f6f6f9)，
    // 会比底色 #f4f5f7 还浅——线在该出现的位置「消失」。这一档就是为这种表面准备的。
    const hex = (value) => {
      const m = /^#([\da-f]{6})$/i.exec(value.trim())
      if (!m) return null
      const n = parseInt(m[1], 16)
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
    }
    const luminance = (rgb) => {
      const [r, g, b] = rgb.map((v) => {
        const c = v / 255
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
      })
      return 0.2126 * r + 0.7152 * g + 0.0722 * b
    }
    const contrast = (a, b) => {
      const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x)
      return (l1 + 0.05) / (l2 + 0.05)
    }
    const tokenOf = (css, name) => new RegExp(`--${name}:\\s*([^;]+);`).exec(css)?.[1].trim()
    // label 列底色走默认外观的 --eb-surface-subtle（tokens.css 的 :root 与 html.dark 各一份）
    const tokensCss = read('styles/tokens.css')
    const darkAt = tokensCss.indexOf('html.dark')
    const subtleOf = (css) => tokenOf(css, 'eb-surface-subtle')

    const cases = [
      { theme: '浅色', line: tokenOf(read('styles/tokens.css'), 'eb-border-on-fill'), fill: subtleOf(tokensCss.slice(0, darkAt)) },
      { theme: '暗色', line: tokenOf(tokensCss.slice(darkAt), 'eb-border-on-fill'), fill: subtleOf(tokensCss.slice(darkAt)) },
    ]
    for (const item of cases) {
      expect(item.line, `${item.theme}未定义 --eb-border-on-fill`).toBeTruthy()
      expect(item.fill, `${item.theme}未定义 --eb-surface-subtle`).toBeTruthy()
      // 只认十六进制：间接引用取不到值就直接失败，别静默放过
      const line = hex(item.line)
      const fill = hex(item.fill)
      expect(line, `${item.theme}的线不是十六进制色值：${item.line}`).not.toBeNull()
      expect(fill, `${item.theme}的底色不是十六进制色值：${item.fill}`).not.toBeNull()
      // 区间而不是下限：要比底色深（1.05 起才看得出分格），但不能重（1.15 往上就从
      // 分隔线变成重线，抢内容）。行线在白底上的步子约 1.08，这是同一档的强度
      const ratio = contrast(line, fill)
      expect(ratio, `${item.theme}有底色表面上的线与底色的对比度 ${ratio.toFixed(3)}`).toBeGreaterThan(1.05)
      expect(ratio, `${item.theme}有底色表面上的线与底色的对比度 ${ratio.toFixed(3)}`).toBeLessThan(1.15)
    }
  })

  it('线令牌五档齐全，浅色暗色都定义，且行线/外框/底色上/描边四档不塌成同一个值', () => {
    // 此前 --eb-border 一个值同时被 light / lighter / extra-light 三个旧名引用，
    // 又兼作「有底色表面上的线」，于是四件事共用一个值：底一换，线就隐形。
    const tokensCss = read('styles/tokens.css')
    const darkAt = tokensCss.indexOf('html.dark')
    const scope = [tokensCss.slice(0, darkAt), tokensCss.slice(darkAt)]
    const names = ['eb-border', 'eb-border-container', 'eb-border-on-fill', 'eb-border-strong', 'eb-border-hover']
    for (const [i, css] of scope.entries()) {
      const theme = i === 0 ? '浅色' : '暗色'
      const values = names.map((name) => new RegExp(`--${name}:\\s*([^;]+);`).exec(css)?.[1].trim())
      for (const [j, value] of values.entries()) {
        expect(value, `${theme}未定义 --${names[j]}`).toBeTruthy()
      }
      // 行线、外框、底色上、描边必须互不相同：塌成一个值就意味着其中某个角色会看不见
      const distinct = new Set(values.slice(0, 4).map((v) => v.toLowerCase()))
      expect(distinct.size, `${theme}四档线令牌塌成了 ${values.slice(0, 4).join(' / ')}`).toBe(4)
    }
  })

  it('线：表达层级的线保留，不被顺手去掉', () => {
    const bodyOf = (selector) => rules(read('styles/appearance.css')).find((rule) => rule.selectors.includes(`html:root ${selector}`))?.body ?? ''
    // 行线、星期行与每行的横线：竖线规则里不能捎带上 border-bottom
    for (const selector of [
      '.eb-table.eb-table--border.eb-table .eb-table__body .eb-table__cell:not(:last-child)',
      '.eb-calendar__cell',
    ]) {
      expect(bodyOf(selector), selector).not.toMatch(/border-(bottom|top)-color:\s*transparent/)
    }    // 没有任何默认外观规则把下面这些线设成透明：折叠条目之间、级联列与列之间、评论回复的引导线、菜单分组线
    const ngRules = rules(read('styles/appearance.css'))
    const removed = ngRules.filter((rule) => /transparent/.test(rule.body)).map((rule) => rule.selectors.join(', ')).join('\n')
    for (const kept of ['.eb-collapse-item', '.eb-cascader-menu:not', '.eb-comment', '.eb-menu-item-group', '.eb-timeline-item__tail']) {
      expect(removed, kept).not.toContain(kept)
    }
    // 独立级联面板用面板圆角与浅描边，列间竖线保留（由相邻列 border-left 绘制）
    expect(bodyOf('.eb-cascader-panel.eb-cascader-panel.is-bordered')).toMatch(/border-radius:\s*var\(--eb-radius-panel\)/)
    expect(read('components/cascader/style.css')).toMatch(/\.eb-cascader-panel\.eb-cascader-panel \.eb-cascader-menu \+ \.eb-cascader-menu/)
    // 左、右方向的标签页用竖线分开导航与内容
    expect(bodyOf('.eb-tabs.eb-tabs--left.eb-tabs .eb-tabs__nav-wrap::after')).not.toMatch(/transparent/)
  })

  it('第四批的默认外观规则覆盖应用壳与悬浮按钮', () => {
    const ngRules = rules(read('styles/appearance.css'))
    const bodyOf = (selector) =>
      ngRules
        .filter((rule) => rule.selectors.includes(`html:root ${selector}`))
        .map((rule) => rule.body)
        .join('\n')
    // 应用壳的线交给壳的令牌：浅色白侧栏与顶栏同为白壳，右线与顶栏底线同走最浅的 --eb-border 衔接成 L 形边界；暗色侧栏不画线
    const tokensCss = read('styles/tokens.css')
    const mapping = rules(tokensCss).find((rule) => rule.selectors.includes('html:root'))?.body ?? ''
    const darkMapping = rules(tokensCss).find((rule) => rule.selectors.includes('html.dark'))?.body ?? ''
    expect(mapping).toMatch(/--eb-sidebar-border:\s*var\(--eb-border\)/)
    expect(darkMapping).toMatch(/--eb-sidebar-border:\s*transparent/)
    expect(mapping).toMatch(/--eb-header-border:\s*var\(--eb-border\)/)
    // 品牌块不带主色光晕
    expect(bodyOf('.eb-layout__logo-mark')).toMatch(/box-shadow:\s*none/)
    // 悬浮按钮：不描边、不上浮；悬停只把底色加深一档；悬停提示与其它浮层一样不描边
    expect(bodyOf('.eb-float-button')).toMatch(/border-color:\s*transparent/)
    expect(bodyOf('.eb-float-button:hover')).toMatch(/transform:\s*none/)
    const hover = bodyOf('.eb-float-button:not(.eb-float-button--primary):not(.eb-float-button--danger):hover')
    expect(hover).toMatch(/background-color:\s*var\(--eb-surface-hover\)/)
    expect(hover).toMatch(/color:\s*var\(--eb-text\)/)
    expect(bodyOf('.eb-float-button__tooltip')).toMatch(/border-color:\s*transparent/)
    // 主色的悬浮按钮与主按钮同色；警示色保留警示色，悬停加深一档
    const primary = bodyOf('.eb-float-button.eb-float-button--primary')
    expect(primary).toMatch(/background-color:\s*var\(--eb-action\)/)
    expect(bodyOf('.eb-float-button.eb-float-button--primary:hover')).toMatch(/background-color:\s*var\(--eb-action-hover\)/)
    expect(bodyOf('.eb-float-button.eb-float-button--danger:hover')).toMatch(/background-color:\s*var\(--eb-color-danger-dark-2\)/)
  })

  it('第四批：贴底的整宽面板统一成一档圆角', () => {
    const roots = rules(read('styles/tokens.css')).filter((rule) => rule.selectors.every((s) => s === 'html:root' || s === ':root'))
    const sheet = roots.map((rule) => rule.body.match(/--eb-radius-sheet:\s*([^;]+);/)?.[1]).find(Boolean)?.trim()
    expect(sheet).toBe('12px')
    const bodyOf = (selector) =>
      rules(read('styles/appearance.css'))
        .filter((rule) => rule.selectors.includes(`html:root ${selector}`))
        .map((rule) => rule.body)
        .join('\n')
    for (const selector of [
      '.eb-action-sheet.is-round .eb-action-sheet__title',
      '.eb-action-sheet.is-round .eb-action-sheet__cancel',
      '.eb-action-sheet.is-round .eb-action-sheet__list',
      '.eb-picker__sheet',
      '.eb-select__sheet',
    ]) {
      expect(bodyOf(selector), selector).toMatch(/border-radius:[^;]*var\(--eb-radius-sheet\)/)
    }
    // 有标题时标题块的下半是直角，与列表连成一体
    expect(bodyOf('.eb-action-sheet.is-round .eb-action-sheet__title')).toMatch(/border-bottom-left-radius:\s*0/)
  })

  it('应用壳、悬浮按钮与页头的修正不改变旧主题的观感（两种外观下结果相同的修正）', () => {
    const bodyOf = (file, selector) => rules(read(file)).find((rule) => rule.selectors.includes(selector))?.body
    // 折叠按钮的过渡逐项列出，不再写 all
    const transition = bodyOf('components/app-layout/style.css', '.eb-layout__collapse-btn') ?? ''
    expect(transition).not.toMatch(/transition:\s*all\b/)
    expect(transition).toMatch(/padding\s+var\(--eb-duration-fast\)/)
    // 实底的悬浮按钮悬停时图标保持白色：通用的悬停规则会把图标染成主色，与底色重合
    const solid = rules(read('components/float-button/style.css')).find((rule) =>
      rule.selectors.length === 2 &&
      rule.selectors.includes('.eb-float-button--primary:hover') &&
      rule.selectors.includes('.eb-float-button--danger:hover'),
    )
    expect(solid?.body).toMatch(/color:\s*#fff/)
    // 页头的标题与说明不被宿主的全局标题、段落样式盖掉。
    // 光靠「容器 + 元素」的选择器不够：文档站那种 html:root .bd-doc h2 是 (0,2,2)，能压过裸 h2 的 (0,2,1)。
    // 标题必须带 eb- 类名，宿主的 `:where(:not([class*='eb-']))` 才会放过它；再用两级类名重置样式。
    const pageHeader = read('components/page-header/index.vue')
    expect(pageHeader).toMatch(/class="eb-page-header__title"/)
    expect(pageHeader).toMatch(/class="eb-page-header__subtitle"/)
    const title = bodyOf('components/page-header/style.css', '.eb-page-header .eb-page-header__title') ?? ''
    expect(title).toMatch(/margin:\s*0/)
    expect(title).toMatch(/padding:\s*0/)
    expect(title).toMatch(/border:\s*0/)
    // font: inherit 先收回宿主写死的字号/字重/行高，再按令牌重设
    expect(title).toMatch(/font:\s*inherit/)
    expect(title).toMatch(/font-size:\s*var\(--eb-font-size-lg\)/)
    expect(title).toMatch(/line-height:\s*28px/)
    expect(bodyOf('components/page-header/style.css', '.eb-page-header .eb-page-header__subtitle')).toMatch(/font-size:\s*var\(--eb-font-size-xs\)/)
    // 窄屏动作区整行落下去，别和标题抢宽度
    expect(read('components/page-header/style.css')).toMatch(/@media \(max-width: 720px\)[\s\S]*?\.eb-page-header__actions[\s\S]*?width:\s*100%/)
  })

  it('复合组件的默认外观规则：表格圆角对齐面板、导入导出不画竖线、堆叠只有顶卡投影', () => {
    const bodyOf = (selector) =>
      rules(read('styles/appearance.css'))
        .filter((rule) => rule.selectors.includes(`html:root ${selector}`))
        .map((rule) => rule.body)
        .join('\n')
    // 表格作为一块独立内容，圆角与卡片、面板同一档，不再跟控件一档
    expect(bodyOf('.eb-table.eb-table')).toMatch(/border-radius:\s*var\(--eb-radius-panel\)/)
    expect(bodyOf('.eb-data-table__loading-mask')).toMatch(/border-radius:\s*var\(--eb-radius-panel\)/)
    // 导入与导出靠留白分开，中间不画竖线
    expect(bodyOf('.eb-import-export-panel__divider')).toMatch(/background-color:\s*transparent/)
    // 列设置的「重置」与彩色链接同一套悬停：加深一档
    expect(bodyOf('.eb-column-settings__reset:hover')).toMatch(/color:\s*var\(--eb-color-primary-dark-2\)/)
    // 堆叠卡片：顶卡用卡片级投影；顶卡与掀起来的那张之外的卡片不带投影
    expect(bodyOf('.eb-stack__item.is-top .eb-stack__card')).toMatch(/box-shadow:\s*var\(--eb-shadow-1\)/)
    const back = bodyOf('.eb-stack__item:not(.is-top):not(.is-peeled) .eb-stack__card')
    expect(back).toMatch(/box-shadow:\s*none/)
    // 圆形的那一摞同理：被压住的圆只留一道页面底色的细边
    expect(bodyOf('.eb-stack__item:not(.is-top):not(.is-peeled) .eb-stack__circle')).toMatch(/box-shadow:\s*0 0 0 2px var\(--eb-bg-color\)/)
    // 卡片与占位的圆角跟卡片一档（焦点环贴着卡片走，两者必须同值）
    expect(bodyOf('.eb-stack__item')).toMatch(/border-radius:\s*var\(--eb-radius-panel\)/)
    expect(bodyOf('.eb-stack__card')).toMatch(/border-radius:\s*var\(--eb-radius-panel\)/)
  })

  it('表格选择列的修正不改变旧主题的观感（两种外观下结果相同的修正）', () => {
    const source = read('components/table/index.vue')
    expect(source).toMatch(/'is-selection':\s*col\.type === 'selection'/)
    expect(source).toMatch(/'is-selection':\s*cell\.col\.type === 'selection'/)
    const bodyOf = (file, selector) => rules(read(file)).find((rule) => rule.selectors.includes(selector))?.body
    expect(bodyOf('components/table/style.css', '.eb-table.eb-table .cell.is-selection')).toMatch(/text-overflow:\s*clip/)
    // 表格页的标题与说明不被宿主的全局标题、段落样式盖掉
    expect(bodyOf('components/table-page/style.css', '.eb-table-page .eb-table-page__title')).toMatch(/font-size:\s*var\(--eb-font-size-lg\)/)
    expect(bodyOf('components/table-page/style.css', '.eb-table-page .eb-table-page__description')).toMatch(/font-size:\s*var\(--eb-font-size-sm\)/)
  })

  it('控件描边只到「看得出有个框」为止，悬停再深一档；时间轴轴线用最浅一档', () => {
    const tokens = rules(read('styles/tokens.css'))
    const light = tokens.find((rule) => rule.selectors.includes(':root'))?.body ?? ''
    const dark = tokens.find((rule) => rule.selectors.includes('html.dark') && /--eb-border/.test(rule.body))?.body ?? ''
    expect(light).toMatch(/--eb-border:\s*#f0f1f5/)
    expect(light).toMatch(/--eb-border-container:\s*#e7e9ef/)
    expect(light).toMatch(/--eb-border-on-fill:\s*#e8ebf1/)
    expect(light).toMatch(/--eb-border-strong:\s*#dfe2e8/)
    expect(light).toMatch(/--eb-border-hover:\s*#c4c9d4/)
    expect(dark).toMatch(/--eb-border:\s*#27272e/)
    expect(dark).toMatch(/--eb-border-container:\s*#31323b/)
    expect(dark).toMatch(/--eb-border-on-fill:\s*#303036/)
    expect(dark).toMatch(/--eb-border-strong:\s*#3e3f4b/)
    expect(dark).toMatch(/--eb-border-hover:\s*#505260/)
    // 相邻两档要拉得开，否则「外框比行线沉一点」看不出来，悬停也没有反馈。
    // 暗色下 container 与 strong 曾经是同一个值（#2d2d32），外框和控件描边分不出层级。
    const luma = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); return (r + g + b) / 3 }
    const lumaOf = (body, name) => luma(body.match(new RegExp(`${name}:\\s*(#[0-9a-fA-F]{6})`))[1])
    const lSet = ['--eb-border', '--eb-border-container', '--eb-border-strong', '--eb-border-hover'].map((n) => lumaOf(light, n))
    expect(lSet[0]).toBeGreaterThan(lSet[1])
    expect(lSet[1]).toBeGreaterThan(lSet[2])
    expect(lSet[2]).toBeGreaterThan(lSet[3])
    // 暗色是反过来的：数值越大越显眼
    const dSet = ['--eb-border', '--eb-border-container', '--eb-border-strong', '--eb-border-hover'].map((n) => lumaOf(dark, n))
    for (let i = 0; i < dSet.length - 1; i++) expect(dSet[i]).toBeLessThan(dSet[i + 1])

    const base = rules(read('styles/appearance.css'))
    const bodyOf = (selector) => base.find((rule) => rule.selectors.includes(selector))?.body
    expect(bodyOf('html:root .eb-timeline')).toMatch(/--eb-timeline-tail-color:\s*var\(--eb-border\)/)
  })

  it('时间滚轮的选中带贯通各列且不压住数字；滑块的数值提示贴近手柄', () => {
    const base = rules(read('styles/appearance.css'))
    const bodyOf = (selector) => base.find((rule) => rule.selectors.includes(selector))?.body
    expect(bodyOf('html:root .eb-time-spinner__wrapper::before')).toMatch(/left:\s*0/)
    expect(bodyOf('html:root .eb-time-spinner__wrapper::before')).toMatch(/right:\s*0/)
    expect(bodyOf('html:root .eb-time-spinner__wrapper::before')).toMatch(/background-color:\s*var\(--eb-surface-subtle\)/)
    expect(bodyOf('html:root .eb-time-spinner__wrapper:first-child::before')).toMatch(/border-radius:\s*var\(--eb-radius-small\) 0 0 var\(--eb-radius-small\)/)
    expect(bodyOf('html:root .eb-time-spinner__wrapper:last-child::before')).toMatch(/border-radius:\s*0 var\(--eb-radius-small\) var\(--eb-radius-small\) 0/)
    expect(bodyOf('html:root .eb-time-spinner__list')).toMatch(/z-index:\s*1/)
    // 滑块数值提示贴近手柄：垂直模式同时把 bottom 复回 auto，避免与 top: 50% 夹扁成横线
    expect(bodyOf('html:root .eb-slider.eb-slider .eb-slider__tooltip')).toMatch(/bottom:\s*calc\(100% - 5px\)/)
    expect(bodyOf('html:root .eb-slider.eb-slider.is-vertical .eb-slider__tooltip')).toMatch(/bottom:\s*auto/)
    expect(bodyOf('html:root .eb-slider.eb-slider.is-vertical .eb-slider__tooltip')).toMatch(/left:\s*calc\(100% - 5px\)/)
  })

  it('两套外观一起修的缺陷：加载遮罩按明暗取色、勾选框对勾居中、半选横线收小、起止格白字、时间面板中间列不再错位', () => {
    // 加载遮罩：浅色下是白，暗色重映射成黑（原先两套都是 50% 的黑）
    expect(rules(read('styles/variables.css')).find((rule) => rule.selectors.includes(':root'))?.body).toMatch(/--eb-mask-color:\s*rgba\(255, 255, 255, 0\.7\)/)
    expect(rules(read('styles/dark.css')).find((rule) => rule.selectors.includes('html.dark'))?.body).toMatch(/--eb-mask-color:\s*rgba\(0, 0, 0, 0\.5\)/)

    const checkbox = rules(read('components/checkbox/style.css'))
    const mark = checkbox.find((rule) => rule.selectors.includes('.eb-checkbox.eb-checkbox .eb-checkbox__inner::after'))?.body ?? ''
    // 对勾按方格中心定位，不再用固定的左上偏移（微提 1px 对齐旋转 45° 后的墨迹重心，上下等距居中）
    expect(mark).toMatch(/top:\s*calc\(50% - 1px\)/)
    expect(mark).toMatch(/left:\s*50%/)
    expect(mark).toMatch(/translate\(-50%, -50%\)/)
    expect(mark).not.toMatch(/\btop:\s*1px/)
    const bar = checkbox.find((rule) => rule.selectors.includes('.eb-checkbox.eb-checkbox .eb-checkbox__input.is-indeterminate .eb-checkbox__inner::before'))?.body ?? ''
    // 半选横线是居中的一小段（原先左右撑满整个方格）
    expect(bar).toMatch(/width:\s*8px/)
    expect(bar).toMatch(/translate\(-50%, -50%\)/)
    expect(bar).not.toMatch(/right:\s*0/)

    // 起止格的数字是白色，悬停也不跳主色
    const picker = rules(read('components/date-picker/style.css'))
    const ends = picker.find((rule) => rule.selectors.includes('.eb-picker__popper.eb-picker__popper .eb-date-table td.start-date .eb-date-table-cell__text'))?.body
    expect(ends).toMatch(/color:\s*#fff/)
    expect(picker.some((rule) => rule.selectors.includes('.eb-picker__popper.eb-picker__popper .eb-date-table td.start-date.available:hover .eb-date-table-cell__text') && /color:\s*#fff/.test(rule.body))).toBe(true)

    // 时间面板：去掉把中间列选中带向左挪的规则
    expect(read('components/date-picker/time-panel.css')).not.toMatch(/right:\s*33\.3%/)
  })

  it('数值动效分流：Statistic 的 flip 按位柔和淡入淡出，StatCard 保持按位滚轮（30 行含进借位）', () => {
    const statistic = read('components/statistic/index.vue')
    expect(statistic).not.toMatch(/<transition name="eb-statistic-flip"/)
    expect(statistic).toMatch(/class="eb-statistic__cell"/)
    expect(statistic).toMatch(/class="eb-statistic__sr"/)
    expect(statistic).toMatch(/eb-statistic__digit--in/)
    expect(read('composables/useDigitRoll.js')).toMatch(/ROLL_ROWS\s*=\s*30/)
    expect(rules(read('components/stat-card/style.css')).find((rule) => rule.selectors.includes('.eb-stat-card__cell'))?.body).toMatch(/contain:\s*paint/)
  })
})

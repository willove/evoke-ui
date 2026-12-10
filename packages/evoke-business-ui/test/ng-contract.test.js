import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  checkVueSource,
  loadContract,
  renderRecipeMarkdown,
  renderRegistryMarkdown,
  REPO_ROOT,
  validateContract,
} from '../scripts/ng/lib.mjs'

const clone = (value) => JSON.parse(JSON.stringify(value))

describe('NG contract — 注册表与配方', () => {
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
    registry.components[0].tokens.push('--eb-ng-not-defined')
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
    expect(orderApproval, 'ng/recipes/ 里应有 order-approval.json').toBeTruthy()
    const recipeDoc = renderRecipeMarkdown(orderApproval, contract.registry)
    expect(registryDoc).toContain('EbDataWorkspace')
    expect(registryDoc).toContain('--eb-ng-inspector-w')
    expect(recipeDoc).toContain('订单审批工作台')
    expect(recipeDoc).toContain('状态矩阵')
    expect(recipeDoc).toContain('pnpm ng:check')
  })
})

describe('NG contract — 生成后静态检查', () => {
  const { registry } = loadContract()

  it('真实订单审批参考页无 error', () => {
    const file = resolve(REPO_ROOT, 'examples/ebui-example-approval/src/pages/ng/NgOrderApproval.vue')
    const findings = checkVueSource(file, readFileSync(file, 'utf8'), registry)
    expect(findings.filter((finding) => finding.severity === 'error')).toEqual([])
  })

  it('扫描范围覆盖整个根模板，嵌套 <template #slot> 之后的违规同样会被抓到', () => {
    const source = `
<template>
  <eb-data-workspace :state="state" @retry="retry">
    <template #views><eb-segmented /></template>
    <eb-ghost-widget />
    <button class="ng-icon-btn"><eb-icon name="more" /></button>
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

  it('主操作计数：对话框内的不计，超过三处提示，写明 ng-primary-audit 后不再提示', () => {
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
    expect(count(page('<!-- ng-primary-audit: 分属不同上下文，任意一屏不超过 2 个 -->'))).toHaveLength(0)
  })

  it('组件经 var() 消费的公开变量视为已定义令牌', () => {
    const { definedTokens } = loadContract()
    expect(definedTokens.has('--eb-table-font-size')).toBe(true)
    expect(definedTokens.has('--eb-ng-not-defined')).toBe(false)
  })

  it('拦截未登记组件、私有 DOM、硬编码颜色、无名称图标按钮和状态缺失', () => {
    const source = `
<template>
  <eb-data-workspace :state="state">
    <eb-ghost-widget />
    <button class="ng-icon-btn"><eb-icon name="more" /></button>
  </eb-data-workspace>
</template>
<style scoped>
.ng-page { color: #ff0000; }
.ng-table :deep(.eb-table__row) { transition: all .2s; }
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
<template><div class="ng-page">页面</div></template>
<style scoped>
.ng-page { max-width: 960px; }
.ng-page__title { color: var(--eb-ng-text) !important; }
</style>`
    const findings = checkVueSource('fixture.vue', source, registry)
    const rules = new Set(findings.map((finding) => finding.rule))
    expect(rules.has('private-max-width')).toBe(true)
    expect(rules.has('important')).toBe(true)
  })
})

describe('NG contract — 对旧组件的 NG 映射', () => {
  const read = (file) => readFileSync(resolve(REPO_ROOT, 'packages/evoke-business-ui/src', file), 'utf8')
  // 去注释后按「选择器 { 声明 }」拆开；@media 外壳会被拆成一条空规则，不影响判断
  const rules = (css) =>
    [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)]
      .map((m) => ({ selectors: m[1].split(',').map((s) => s.trim()).filter(Boolean), body: m[2] }))
      .filter((rule) => rule.body.trim())
  const scoped = (rule) => rule.selectors.every((s) => /^html:not\(\.eb-old-theme\)(?![\w-])/.test(s))

  it('ng-base.css 的每条规则都挂在 html:not(.eb-old-theme) 下，加 eb-old-theme 可完整退回旧版', () => {
    const unscoped = rules(read('styles/ng-base.css')).filter((rule) => !scoped(rule))
    expect(unscoped.map((rule) => rule.selectors.join(', '))).toEqual([])
  })

  it('ng-tokens.css 里改写基础令牌的规则只出现在 html:not(.eb-old-theme) 下', () => {
    const rewrites = rules(read('styles/ng-tokens.css')).filter((rule) => /--eb-(?!ng-)[\w-]+\s*:/.test(rule.body))
    expect(rewrites.length).toBeGreaterThan(0)
    expect(rewrites.filter((rule) => !scoped(rule)).map((rule) => rule.selectors.join(', '))).toEqual([])
  })

  it('映射覆盖字号、圆角、阴影、时长、控件高度、焦点环与壳的令牌', () => {
    const main = rules(read('styles/ng-tokens.css')).find((rule) => rule.selectors.includes('html:not(.eb-old-theme)') && !rule.selectors.some((s) => s.includes('dark')))
    const names = new Set([...main.body.matchAll(/(--eb-[\w-]+)\s*:/g)].map((m) => m[1]))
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
    expect(names.has('--eb-component-size-small')).toBe(false)
  })

  it('三种密度都有 NG 的控件高度档位', () => {
    const css = read('styles/ng-tokens.css')
    expect(css).toMatch(/html\[data-eb-density='compact'\]\s*\{[^}]*--eb-ng-control-h:\s*30px/)
    expect(css).toMatch(/html\:not\(\.eb-old-theme\)\[data-eb-density='compact'\]\s*\{[^}]*--eb-component-size-large:\s*32px/)
    expect(css).toMatch(/html\:not\(\.eb-old-theme\)\[data-eb-density='loose'\]\s*\{[^}]*--eb-component-size:\s*36px[^}]*--eb-component-size-large:\s*40px/)
  })

  it('应用壳样式不再承担全局映射，映射只写在 styles 里', () => {
    expect(read('components/app-shell/style.css')).not.toMatch(/^html\:not\(\.eb-old-theme\)/m)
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

  it('第二批的 NG 规则覆盖日历、日期时间编辑器、颜色选择器、上传、穿梭框与滑块', () => {
    const selectors = rules(read('styles/ng-base.css')).flatMap((rule) => rule.selectors)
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
      expect(selectors.includes(`html:not(.eb-old-theme) ${selector}`), selector).toBe(true)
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

  it('第三批的 NG 规则覆盖评分、分隔面板、链接、排版复制按钮与 JSON 查看器', () => {
    const ngRules = rules(read('styles/ng-base.css'))
    // 同一选择器出现多条时全部拼起来断言，免得后一条把前一条盖掉而测试照样通过
    const bodyOf = (selector) =>
      ngRules
        .filter((rule) => rule.selectors.includes(`html:not(.eb-old-theme) ${selector}`))
        .map((rule) => rule.body)
        .join('\n')
    expect(bodyOf('.eb-rate.eb-rate:not(.is-disabled):not(.is-readonly) .eb-rate__item:hover .eb-rate__icon--active')).toMatch(/transform:\s*none/)
    expect(bodyOf('.eb-splitter__bar.is-draggable:hover:not(.is-dragging)')).toMatch(/background:\s*var\(--eb-ng-border-hover\)/)
    expect(bodyOf('.eb-splitter__bar-btn:hover')).toMatch(/color:\s*var\(--eb-ng-text\)/)
    expect(bodyOf('.eb-splitter__bar-btn:hover')).toMatch(/background:\s*var\(--eb-ng-surface-hover\)/)
    for (const type of ['primary', 'success', 'warning', 'danger']) {
      expect(bodyOf(`.eb-link.eb-link.eb-link--${type}:hover`), type).toContain(`color: var(--eb-color-${type}-dark-2)`)
    }
    for (const selector of ['.eb-typography__copy:hover', '.eb-json-viewer__btn:hover']) {
      expect(bodyOf(selector), selector).toMatch(/color:\s*var\(--eb-ng-text\)/)
      expect(bodyOf(selector), selector).toMatch(/background-color:\s*var\(--eb-ng-surface-hover\)/)
    }
  })

  it('数据展示组件的数值与说明文字走字号令牌，过渡不写 all（两种外观下结果相同的修正）', () => {
    const bodyOf = (file, selector) => rules(read(file)).find((rule) => rule.selectors.includes(selector))?.body
    // xl 与 md 两档在 NG 下没有重映射，换成别的档位会让数值在 NG 下变小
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

  it('NG 圆角三档：标签 4、控件 6、面板 8；紧凑档面板收到 6', () => {
    const css = read('styles/ng-tokens.css')
    // NG 自有变量定义在 :root，基础令牌的映射写在 html:not(.eb-old-theme) 上，两处合起来查
    const roots = rules(css).filter((rule) => rule.selectors.every((s) => s === 'html:not(.eb-old-theme)' || s === ':root'))
    const value = (name) => roots.map((rule) => rule.body.match(new RegExp(`${name}:\\s*([^;]+);`))?.[1]).find(Boolean)?.trim()
    expect(value('--eb-ng-radius-mini')).toBe('4px')
    expect(value('--eb-ng-radius-small')).toBe('4px')
    expect(value('--eb-ng-radius-control')).toBe('6px')
    expect(value('--eb-ng-radius-panel')).toBe('8px')
    expect(value('--eb-ng-radius-shell')).toBe('0px')
    // 基础圆角令牌随三档走：旧的 xs 不再被映射到别处
    expect(value('--eb-radius-sm')).toBe('var(--eb-ng-radius-small)')
    expect(value('--eb-radius-md')).toBe('var(--eb-ng-radius-control)')
    expect(value('--eb-radius-lg')).toBe('var(--eb-ng-radius-panel)')
    expect(value('--eb-radius-xl')).toBe('var(--eb-ng-radius-panel)')
    // 紧凑密度下面板再收一档；这条写在密度块里，旧主题不消费 NG 自有变量，不受影响
    const compact = rules(css).find((rule) => rule.selectors.includes("html[data-eb-density='compact']"))?.body ?? ''
    expect(compact).toMatch(/--eb-ng-radius-panel:\s*6px/)
  })

  it('线：同一个组件内部的部件之间不画线', () => {
    // 同一选择器出现多条时全部拼起来断言（前几批也给这些选择器写过规则）
    const ngRules = rules(read('styles/ng-base.css'))
    const bodyOf = (selector) =>
      ngRules
        .filter((rule) => rule.selectors.includes(`html:not(.eb-old-theme) ${selector}`))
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
    expect(bodyOf('.eb-tabs.eb-tabs--card.eb-tabs .eb-tabs__item.is-active')).toMatch(/background-color:\s*var\(--eb-ng-surface-active\)/)
    // 时间滚轮的选中带是一块浅底，不靠上下两条线
    expect(bodyOf('.eb-time-spinner__wrapper::before')).toMatch(/border-color:\s*transparent/)
    expect(bodyOf('.eb-time-spinner__wrapper::before')).toMatch(/background-color:\s*var\(--eb-ng-surface-subtle\)/)
    // 标签：浅底不描边；描边形态与深色实底标签保持原样
    expect(bodyOf('.eb-tag.eb-tag:not(.eb-tag--dark):not(.is-hit)')).toMatch(/--eb-tag-border-color:\s*transparent/)
    // 查询筛选区：用一块浅底承托，不描边
    expect(bodyOf('.eb-search-filter')).toMatch(/border-color:\s*transparent/)
    expect(bodyOf('.eb-search-filter')).toMatch(/background-color:\s*var\(--eb-ng-surface-subtle\)/)
  })

  it('线：表格、日历、描述列表只留阅读要用的线；浮层不描边', () => {
    const bodyOf = (selector) =>
      rules(read('styles/ng-base.css'))
        .filter((rule) => rule.selectors.includes(`html:not(.eb-old-theme) ${selector}`))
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
    ]
    for (const [selector, prop] of transparent) {
      expect(bodyOf(selector), `${selector} { ${prop} }`).toMatch(new RegExp(`${prop}:\\s*transparent`))
    }
    // 表格默认带浅灰外围容器框与面板圆角，border 态列间用极浅竖线
    expect(bodyOf('.eb-table.eb-table')).toMatch(/border:\s*1px solid var\(--eb-ng-border-strong\)/)
    expect(bodyOf('.eb-table.eb-table--border.eb-table .eb-table__body .eb-table__cell:not(:last-child)')).toMatch(/border-right-color:\s*var\(--eb-ng-border\)/)
    // 描述列表采用最浅一档浅灰圆角外框（与表格的 --eb-ng-border-strong 区分开）
    expect(bodyOf('.eb-descriptions.eb-descriptions .eb-descriptions__body')).toMatch(/border:\s*1px solid var\(--eb-ng-border\)/)
    expect(bodyOf('.eb-descriptions.eb-descriptions.is-bordered .eb-descriptions__cell')).toMatch(/border-right:\s*1px solid var\(--eb-ng-border\)/)
    expect(bodyOf('.eb-popper')).toMatch(/--eb-arrow-edge:\s*transparent/)
  })

  it('线：表达层级的线保留，不被顺手去掉', () => {
    const bodyOf = (selector) => rules(read('styles/ng-base.css')).find((rule) => rule.selectors.includes(`html:not(.eb-old-theme) ${selector}`))?.body ?? ''
    // 行线、星期行与每行的横线：竖线规则里不能捎带上 border-bottom
    for (const selector of [
      '.eb-table.eb-table--border.eb-table .eb-table__body .eb-table__cell:not(:last-child)',
      '.eb-calendar__cell',
    ]) {
      expect(bodyOf(selector), selector).not.toMatch(/border-(bottom|top)-color:\s*transparent/)
    }
    // 没有任何 NG 规则把下面这些线设成透明：折叠条目之间、级联列与列之间、评论回复的引导线、菜单分组线
    const ngRules = rules(read('styles/ng-base.css'))
    const removed = ngRules.filter((rule) => /transparent/.test(rule.body)).map((rule) => rule.selectors.join(', ')).join('\n')
    for (const kept of ['.eb-collapse-item', '.eb-cascader-menu:not', '.eb-comment', '.eb-menu-item-group', '.eb-timeline-item__tail']) {
      expect(removed, kept).not.toContain(kept)
    }
    // 独立级联面板用面板圆角与浅描边，列间竖线保留（由相邻列 border-left 绘制）
    expect(bodyOf('.eb-cascader-panel.eb-cascader-panel.is-bordered')).toMatch(/border-radius:\s*var\(--eb-ng-radius-panel\)/)
    expect(read('components/cascader/style.css')).toMatch(/\.eb-cascader-panel\.eb-cascader-panel \.eb-cascader-menu \+ \.eb-cascader-menu/)
    // 左、右方向的标签页用竖线分开导航与内容
    expect(bodyOf('.eb-tabs.eb-tabs--left.eb-tabs .eb-tabs__nav-wrap::after')).not.toMatch(/transparent/)
  })

  it('第四批的 NG 规则覆盖应用壳与悬浮按钮', () => {
    const ngRules = rules(read('styles/ng-base.css'))
    const bodyOf = (selector) =>
      ngRules
        .filter((rule) => rule.selectors.includes(`html:not(.eb-old-theme) ${selector}`))
        .map((rule) => rule.body)
        .join('\n')
    // 应用壳的线交给壳的令牌：侧栏不画线，顶栏留最浅的一条
    const mapping = rules(read('styles/ng-tokens.css')).find((rule) => rule.selectors.includes('html:not(.eb-old-theme)'))?.body ?? ''
    expect(mapping).toMatch(/--eb-sidebar-border:\s*transparent/)
    expect(mapping).toMatch(/--eb-header-border:\s*var\(--eb-ng-border\)/)
    // 品牌块不带主色光晕
    expect(bodyOf('.eb-layout__logo-mark')).toMatch(/box-shadow:\s*none/)
    // 悬浮按钮：不描边、不上浮；悬停只把底色加深一档；悬停提示与其它浮层一样不描边
    expect(bodyOf('.eb-float-button')).toMatch(/border-color:\s*transparent/)
    expect(bodyOf('.eb-float-button:hover')).toMatch(/transform:\s*none/)
    const hover = bodyOf('.eb-float-button:not(.eb-float-button--primary):not(.eb-float-button--danger):hover')
    expect(hover).toMatch(/background-color:\s*var\(--eb-ng-surface-hover\)/)
    expect(hover).toMatch(/color:\s*var\(--eb-ng-text\)/)
    expect(bodyOf('.eb-float-button__tooltip')).toMatch(/border-color:\s*transparent/)
    // 主色的悬浮按钮与主按钮同色；警示色保留警示色，悬停加深一档
    const primary = bodyOf('.eb-float-button.eb-float-button--primary')
    expect(primary).toMatch(/background-color:\s*var\(--eb-ng-action\)/)
    expect(bodyOf('.eb-float-button.eb-float-button--primary:hover')).toMatch(/background-color:\s*var\(--eb-ng-action-hover\)/)
    expect(bodyOf('.eb-float-button.eb-float-button--danger:hover')).toMatch(/background-color:\s*var\(--eb-color-danger-dark-2\)/)
  })

  it('第四批：贴底的整宽面板统一成一档圆角', () => {
    const roots = rules(read('styles/ng-tokens.css')).filter((rule) => rule.selectors.every((s) => s === 'html:not(.eb-old-theme)' || s === ':root'))
    const sheet = roots.map((rule) => rule.body.match(/--eb-ng-radius-sheet:\s*([^;]+);/)?.[1]).find(Boolean)?.trim()
    expect(sheet).toBe('12px')
    const bodyOf = (selector) =>
      rules(read('styles/ng-base.css'))
        .filter((rule) => rule.selectors.includes(`html:not(.eb-old-theme) ${selector}`))
        .map((rule) => rule.body)
        .join('\n')
    for (const selector of [
      '.eb-action-sheet.is-round .eb-action-sheet__title',
      '.eb-action-sheet.is-round .eb-action-sheet__cancel',
      '.eb-action-sheet.is-round .eb-action-sheet__list',
      '.eb-picker__sheet',
      '.eb-select__sheet',
    ]) {
      expect(bodyOf(selector), selector).toMatch(/border-radius:[^;]*var\(--eb-ng-radius-sheet\)/)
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
    // 页头的标题与说明不被宿主的全局标题、段落样式盖掉
    expect(read('components/page-header/index.vue')).toMatch(/class="eb-page-header__subtitle"/)
    expect(bodyOf('components/page-header/style.css', '.eb-page-header .eb-page-header__main h2')).toMatch(/font-size:\s*var\(--eb-font-size-lg\)/)
    expect(bodyOf('components/page-header/style.css', '.eb-page-header .eb-page-header__subtitle')).toMatch(/font-size:\s*var\(--eb-font-size-xs\)/)
  })

  it('复合组件的 NG 规则：表格圆角对齐面板、导入导出不画竖线、堆叠只有顶卡投影', () => {
    const bodyOf = (selector) =>
      rules(read('styles/ng-base.css'))
        .filter((rule) => rule.selectors.includes(`html:not(.eb-old-theme) ${selector}`))
        .map((rule) => rule.body)
        .join('\n')
    // 表格作为一块独立内容，圆角与卡片、面板同一档，不再跟控件一档
    expect(bodyOf('.eb-table.eb-table')).toMatch(/border-radius:\s*var\(--eb-ng-radius-panel\)/)
    expect(bodyOf('.eb-data-table__loading-mask')).toMatch(/border-radius:\s*var\(--eb-ng-radius-panel\)/)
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
    expect(bodyOf('.eb-stack__item')).toMatch(/border-radius:\s*var\(--eb-ng-radius-panel\)/)
    expect(bodyOf('.eb-stack__card')).toMatch(/border-radius:\s*var\(--eb-ng-radius-panel\)/)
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
    const tokens = rules(read('styles/ng-tokens.css'))
    const light = tokens.find((rule) => rule.selectors.includes(':root'))?.body ?? ''
    const dark = tokens.find((rule) => rule.selectors.includes('html.dark') && /--eb-ng-border/.test(rule.body))?.body ?? ''
    expect(light).toMatch(/--eb-ng-border:\s*#f0f0f3/)
    expect(light).toMatch(/--eb-ng-border-strong:\s*#e4e4e9/)
    expect(light).toMatch(/--eb-ng-border-hover:\s*#d2d5df/)
    expect(dark).toMatch(/--eb-ng-border:\s*#262629/)
    expect(dark).toMatch(/--eb-ng-border-strong:\s*#2d2d32/)
    expect(dark).toMatch(/--eb-ng-border-hover:\s*#38383f/)
    // 三档由浅到深，悬停与静置之间要拉得开，否则悬停没有反馈
    const luma = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); return (r + g + b) / 3 }
    expect(luma('#f0f0f3')).toBeGreaterThan(luma('#e4e4e9'))
    expect(luma('#e4e4e9')).toBeGreaterThan(luma('#d2d5df'))
    expect(luma('#2d2d32')).toBeLessThan(luma('#38383f'))

    const base = rules(read('styles/ng-base.css'))
    const bodyOf = (selector) => base.find((rule) => rule.selectors.includes(selector))?.body
    expect(bodyOf('html:not(.eb-old-theme) .eb-timeline')).toMatch(/--eb-timeline-tail-color:\s*var\(--eb-ng-border\)/)
  })

  it('时间滚轮的选中带贯通各列且不压住数字；滑块的数值提示贴近手柄', () => {
    const base = rules(read('styles/ng-base.css'))
    const bodyOf = (selector) => base.find((rule) => rule.selectors.includes(selector))?.body
    expect(bodyOf('html:not(.eb-old-theme) .eb-time-spinner__wrapper::before')).toMatch(/left:\s*0/)
    expect(bodyOf('html:not(.eb-old-theme) .eb-time-spinner__wrapper::before')).toMatch(/right:\s*0/)
    expect(bodyOf('html:not(.eb-old-theme) .eb-time-spinner__wrapper::before')).toMatch(/background-color:\s*var\(--eb-ng-surface-subtle\)/)
    expect(bodyOf('html:not(.eb-old-theme) .eb-time-spinner__wrapper:first-child::before')).toMatch(/border-radius:\s*var\(--eb-ng-radius-small\) 0 0 var\(--eb-ng-radius-small\)/)
    expect(bodyOf('html:not(.eb-old-theme) .eb-time-spinner__wrapper:last-child::before')).toMatch(/border-radius:\s*0 var\(--eb-ng-radius-small\) var\(--eb-ng-radius-small\) 0/)
    expect(bodyOf('html:not(.eb-old-theme) .eb-time-spinner__list')).toMatch(/z-index:\s*1/)
    // 滑块数值提示贴近手柄：垂直模式同时把 bottom 复回 auto，避免与 top: 50% 夹扁成横线
    expect(bodyOf('html:not(.eb-old-theme) .eb-slider.eb-slider .eb-slider__tooltip')).toMatch(/bottom:\s*calc\(100% - 5px\)/)
    expect(bodyOf('html:not(.eb-old-theme) .eb-slider.eb-slider.is-vertical .eb-slider__tooltip')).toMatch(/bottom:\s*auto/)
    expect(bodyOf('html:not(.eb-old-theme) .eb-slider.eb-slider.is-vertical .eb-slider__tooltip')).toMatch(/left:\s*calc\(100% - 5px\)/)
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

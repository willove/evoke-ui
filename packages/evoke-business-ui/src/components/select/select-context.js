/**
 * Select 子组件契约（Option/OptionGroup 向 Select provide/inject）
 */
import { inject, provide } from 'vue'

export const selectContextKey = Symbol('ebSelectContext')
export const optionGroupContextKey = Symbol('ebOptionGroupContext')

/**
 * EbOption / EbOptionGroup 消费 Select 上下文
 */
export function useSelectContext() {
  return inject(selectContextKey, null)
}

/**
 * EbSelect 提供上下文（plain object，禁止 reactive 包装）
 */
export function provideSelectContext(context) {
  provide(selectContextKey, context)
}

export function useOptionGroupContext() {
  return inject(optionGroupContextKey, null)
}

export function provideOptionGroupContext(context) {
  provide(optionGroupContextKey, context)
}

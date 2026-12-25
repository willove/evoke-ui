export type LocaleMessage = string | ((...args: never[]) => string) | LocaleMessages | readonly string[]
export interface LocaleMessages {
  [key: string]: LocaleMessage
}
export const zhCN: LocaleMessages
export const en: LocaleMessages
export const enUS: LocaleMessages
export const ja: LocaleMessages
export const zhTW: LocaleMessages
export const ko: LocaleMessages
export const es: LocaleMessages
export const pt: LocaleMessages
export function isPlainObject(value: unknown): value is Record<string, unknown>
export function mergeMessages(base: LocaleMessages, override?: LocaleMessages): LocaleMessages
export function useLocaleEntry(name: string, lang: unknown): { lang: (n: string) => unknown }

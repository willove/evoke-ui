import { withBase } from 'vitepress'
import { withHtml } from '../withHtml.mjs'

/** 链接 href 用的站内地址：加站点前缀，再补成服务器能直接响应的写法（见 withHtml.mjs） */
export function pageHref(path) {
  return withBase(withHtml(path))
}

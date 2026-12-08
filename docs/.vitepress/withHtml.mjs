/**
 * 站内路径补成服务器能直接响应的写法：目录首页以 / 结尾，其余页面带 .html。
 * 线上 nginx 只按真实文件响应、不补 .html，裸路径（/components/button）直接打开是 404；
 * 新标签页打开、复制链接、搜索引擎抓取拿到的都是 href 原文，所以 href 要写全。
 * 单页跳转不受影响：路由自己会补 .html，两种写法等价。
 */
export function withHtml(path) {
  const [pure, ...rest] = path.split(/(?=[?#])/)
  if (!pure.startsWith('/') || pure.startsWith('//') || /^[a-z]+:/i.test(pure)) return path
  if (pure.endsWith('/') || pure.endsWith('.html')) return path
  return `${pure}.html${rest.join('')}`
}

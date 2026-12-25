---
aside: false
---

# 案例：AI 产品首屏

AI 产品的官网首屏不只是「介绍」——用户进门就想试。本案例用 [EvAiPromptBox](/components/ai-prompt-box) 做首屏主交互：展示体标题 + 主色渐变高亮 + 大输入台 + **就地作答**面板，发送即见流式回答。已接入主题工作台，换主色后高亮文字与光晕同步变色。

**用到的组件**：[EvNavbar](/components/navbar) · [EvButton](/components/button) · [EvAiPromptBox](/components/ai-prompt-box)

<script setup>
import ThemeStudio from '../.vitepress/theme/ThemeStudio.vue'
</script>

<div class="theme-studio-doc">
  <ThemeStudio initial-view="ai-landing" />
</div>

## 搭建要点

- **输入台就是主角**：首屏不再放「注册按钮 + 产品截图」，而是一个能直接用的 AI 输入台，访客在营销页就完成第一次调用。
- **标题渐变只用主色阶**：文字高亮用 `linear-gradient(120deg, var(--ev-color-primary) 15%, var(--ev-color-primary-dark-2) 90%)` 做同一主色的明度过渡，不再写死紫色 `#7c5cff`，换肤时不会突兀跳出另一种色相；背景淡雾用 `var(--ev-color-primary-light-9)` 径向渐隐。
- **场景预设替用户写好提示词**：`scenes` 一键切语境（文案 / 解读 / 翻译 / 代码），示例问题点击直发。
- **就地作答，不要跳页**：回答面板贴在输入台下方，`white-space: pre-wrap` + 打字光标模拟流式；面板头展示本次「场景 · 能力 · 模型」元信息。
- **生成可停**：`stoppable` 让发送钮在流式期间变停止钮，演示清计时器、生产换 `AbortController`。

## 关键代码

首屏输入台与作答绑定：

```vue
<EvAiPromptBox
  v-model:scene="sceneKey"
  v-model:active-capabilities="activeCapabilities"
  v-model:model="modelKey"
  :scenes="scenes"
  :capabilities="capabilities"
  :models="models"
  :quota="{ label: '免费额度 100%', percent: 100 }"
  stoppable
  :loading="answering"
  @send="send"
  @stop="stopAnswer"
/>
```

`send` 载荷就是完整调用上下文——真实接入时把它交给模型服务流接口，把流式片段追加进 `answer`：

```js
function send(payload) {
  // payload = { text, scene, capabilities, model, attachments }
  answerMeta.value = formatContext(payload)   // 「场景 · 能力 · 模型」
  const stream = myModelApi.stream(payload)   // fetch / SSE
  for await (const chunk of stream) answer.value += chunk
}
```

## 接入真实产品

- `MOCK_REPLIES` 换成模型服务返回流；场景键映射为 system prompt 或路由到不同模型；
- 额度 `quota` 接配额接口，`quota-click` 跳转套餐页；
- 登录态下可加历史会话入口，跳转完整对话工作台（business/chat 包的 `EbAiConsole`，工作台 Chat 视图可直接预览）。

## 源码与预览

- 完整页面组件：`docs-web/.vitepress/theme/case-sites/AiFirstScreen.vue`
- 工作台全屏（预选本案例）：[打开](/cases/live/theme-studio?view=ai-landing)
- 原生独立页面（跟随文档站明暗）：[打开](/cases/live/ai-landing)

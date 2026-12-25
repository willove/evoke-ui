---
aside: false
---

# 案例：云笔记工作台

Evoke UI 不只能搭营销页——表单、卡片、时间线这些「应用感」组件拼起来，一样能做出轻量的工具型界面。本案例「cumubase 云笔记」是一个可以直接操作的笔记工作台：搜索过滤、状态切换、选中编辑、收藏与归档全部在本地 `ref` 里运行，并已接入主题工作台。

**用到的组件**：[EvNavbar](/components/navbar) · [EvInput](/components/input) · [EvTabs](/components/tabs) · [EvCard](/components/card) · [EvTag](/components/tag) · [EvIconButton](/components/icon-button) · [EvAvatar](/components/avatar) · [EvField](/components/field) · [EvTextarea](/components/textarea) · [EvButton](/components/button) · [EvTimeline](/components/timeline) · [EvFooter](/components/footer)

<script setup>
import ThemeStudio from '../.vitepress/theme/ThemeStudio.vue'
</script>

<div class="theme-studio-doc">
  <ThemeStudio initial-view="notes" />
</div>

## 搭建要点

- **工作台 = 列表栏 + 编辑栏**：一个两列 grid（`minmax(0, 1.15fr) minmax(0, 1fr)`）就够，宽度沿用 `--ev-container-width`（1152px），窄屏降为单列。
- **搜索与筛选正交**：顶栏搜索词对标题、正文、标签做包含匹配，Tab 负责状态过滤；无结果时给「清空筛选」按钮。
- **可点卡片与防冒泡**：`EvCard` 点击切换 `selected`，收藏按钮用 `@click.stop` 阻止冒泡；选中态用 `is-active` 类高亮。
- **编辑面板即改即得**：`EvField` 包住标题、内容与标签，`v-model` 直接绑到选中笔记；标签可关闭删除、可点击添加，「保存」更新时间与按钮反馈。
- **主题统一**：顶栏只保留搜索与头像，不再放独立的 `EvThemeToggle`；圆角与明暗由工作台底栏令牌驱动。

## 关键代码

列表过滤逻辑（搜索词与 Tab 两个条件正交）：

```js
const filtered = computed(() =>
  notes.value.filter((n) => {
    const byTab = tab.value === 'all' || n.status === tab.value
    const q = query.value.trim().toLowerCase()
    const byQuery =
      !q ||
      `${n.title} ${n.content} ${n.tags.join(' ')}`.toLowerCase().includes(q)
    return byTab && byQuery
  })
)
```

编辑面板用 `EvField` 包住控件，`v-model` 直接绑到选中笔记的字段上：

```vue
<EvField label="内容">
  <EvTextarea v-model="selected.content" :rows="7" :maxlength="300" />
</EvField>
<div class="cn-editor__actions">
  <EvButton size="small" icon="check" @click="saveNote">保存</EvButton>
  <EvButton size="small" variant="outline" @click="toggleArchive(selected)">归档</EvButton>
</div>
```

## 源码与预览

- 完整页面组件：`docs-web/.vitepress/theme/case-sites/NotesSite.vue`
- 工作台全屏（预选本案例）：[打开](/cases/live/theme-studio?view=notes)
- 原生独立页面（跟随文档站明暗）：[打开](/cases/live/notes)

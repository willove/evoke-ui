<script setup>
import KnowledgeConsole from '../../examples/ebui-example-knowledge/src/pages/KnowledgeConsole.vue'
import knowledgeSource from '../../examples/ebui-example-knowledge/src/pages/KnowledgeConsole.vue?raw'
</script>

# 知识库

面向「知识内容整理、知识图谱、问答库」的协作办公场景：统一 `EbAppShell` 应用壳（云眠数科 · 知识空间）内三个模块 —— 知识文档（目录树 + 检索筛选 + 正文阅读与编辑）、问答库（分类与关键词检索 + 折叠问答）、知识图谱（关系图与节点详情联动文档阅读）。

<a class="bd-live-link" href="/examples/live/knowledge">在全屏示例中心打开「知识库」</a>

## 在线预览

试试：点任意文档标题进入右侧正文阅读视图，「编辑文档」保存后标题与正文同步更新；「新建文档」选择目录提交后出现在对应分类；「新增问答」会展开新发布的问答；图谱右侧点击相关文档可直接跳回阅读视图。

<DocExample :code="knowledgeSource">
  <KnowledgeConsole />
</DocExample>

## 组件构成

| 组件 | 在本场景中的角色 |
| --- | --- |
| AppShell / Menu | 统一品牌壳与三模块导航，顶栏通知 Popover 绑定真实未读数并可直达文档 |
| Tree | 知识目录树：`filter-node-method` + `filter()` 搜索、选中筛选文章（再点取消） |
| DataTable + Dialog | 文档列表、正文阅读视图与新建/编辑弹窗（更新同一响应式数据源） |
| Segmented + Collapse | 问答分类与关键词双维筛选，使用折叠面板组织问答内容 |
| DetailDescriptions | 图谱节点属性（节点类型 / 关联节点数 / 挂载文档数） |
| SVG 关系图 | 固定布局知识图谱（原生 SVG 连线 + 绝对定位节点按钮），点选联动邻居高亮 |

## 关键实现说明

**目录树与列表联动**。树节点选中时聚合该层级（含子级）下的全部文章；再点一次同一节点取消筛选回到全量——两级语义靠一个可空 `categoryId` 实现。

**阅读、编辑与新建共享同一份响应式数据**。点击文档标题进入右侧阅读视图，编辑保存直接写回 `articles` 条目并刷新 `updatedAt`；新建文档写入对应目录分类后立即可见。`EbCollapse` 负责问答展开，「有帮助」按钮每人限点一次防止重复计数。

**零依赖知识图谱**。节点坐标（百分比）与边关系均为静态数据，SVG `viewBox 0 0 100 100` + `preserveAspectRatio="none"` 平铺到容器；点选节点后关联连线与邻居节点高亮（统一使用主色与边框令牌），右侧展示节点属性、关联知识标签与相关文档；点击相关文档直接切换到知识文档模块并打开该文正文。

## 本地运行

```bash
pnpm --filter @wil-works/ebui-example-knowledge dev   # http://localhost:8627
```

```text
examples/ebui-example-knowledge/
  src/
    App.vue
    pages/
      KnowledgeConsole.vue   # 本页预览的源码（骨架 + 三模块挂载）
      mock.js                # 目录树 / 文章 / 问答 / 图谱节点与边
      modules/
        DocsCenter.vue       # 知识文档（目录树 + 文章列表）
        FaqBank.vue          # 问答库（检索 + 展开式问答）
        KnowledgeGraph.vue   # 知识图谱（关系图 + 节点详情）
```

## 接入真实业务

- 目录树与文章列表分别对接「知识分类」与「知识条目」接口，树节点选中即带分类参数查询；
- 图谱数据换为图数据库（如 Neo4j）的关联查询结果；节点坐标可由力导向布局预计算后固化；
- 问答库接「问题 + 最佳答案」数据源，点赞 / 采纳走真实反馈接口。

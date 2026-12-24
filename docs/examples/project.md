<script setup>
import ProjectConsole from '../../examples/ebui-example-project/src/pages/ProjectConsole.vue'
import projectSource from '../../examples/ebui-example-project/src/pages/ProjectConsole.vue?raw'
</script>

# 项目协作

面向「项目规划 / 进度计划管理 / 团队资源用量」的协作办公场景：统一 `EbAppShell` 应用壳内三个模块 —— 项目总览（组合指标 + 立项与详情闭环）、进度计划（里程碑推进 + 任务分解）、团队用量（配额额度墙 + 成员消耗明细）。

<a class="bd-live-link" href="/examples/live/project">在全屏示例中心打开「项目协作」</a>

## 在线预览

试试：「新建立项」提交一个真实项目后回到列表查看新行；行内「详情」打开项目抽屉；右上角铃铛点开项目动态并标记已读；「团队用量」中调整套餐额度会实时改变资源上限。

<DocExample :code="projectSource">
  <ProjectConsole />
</DocExample>

## 组件构成

| 组件 | 在本场景中的角色 |
| --- | --- |
| AppShell / Menu | 统一「云眠数科 · 研发协作」品牌壳与三模块导航（`active-menu` 受控高亮，面包屑不带外链） |
| 指标卡栅格 | 三个子页统一的 4 卡指标骨架，数值与说明均实时计算 |
| DataTable + Progress | 项目列表、任务分解、成员用量三张表（进度列内嵌 Progress） |
| **GanttProgress** | 里程碑阶段柱：completed / active / pending 三态高度 + 贯穿连接线 + active 脉冲 |
| **CreditsProgress** | AI Credits / 存储 / API 调用 / 构建时长四类配额额度墙（刷新周期头 + 超额转红） |
| Segmented | 进度计划项目切换器与节点关联范围切换（仅更新数据，不打断阅读） |
| CellStack + StatusTag | 项目 / 任务 / 成员的双行标识与状态标签 |
| Dialog + Drawer + Popover | 新建立项、项目详情抽屉、套餐额度调整与项目动态通知 |

## 关键实现说明

**CreditsProgress 表达「配额型资源」**。席位、AI Credits、存储、API 调用这类资源的共同语义是「已用 / 总量 / 刷新周期」，组件按容器宽度自适应栅格根数，剩余不足 20% 高亮、超额自动转红：

```vue
<eb-credits-progress
  :used="q.used"
  :total="q.total"
  :refresh-date="q.refreshDate"
  :refresh-label="q.refreshLabel"
/>
```

**GanttProgress 表达「阶段推进」**。stages 数组声明里程碑（status 三态 + 可选 date），组件自动换算整体推进比例并绘制贯穿连接线，active 阶段脉冲提示当前焦点：

```vue
<eb-gantt-progress :stages="project.stages" />
```

**模块间联动**。项目总览的「进度计划」按钮通过 `defineExpose` 调用进度计划模块的 `selectProject(id)`，实现跨模块选中项目——比事件总线更直观的兄弟模块通信方式。

## 本地运行

```bash
pnpm --filter @wil-works/ebui-example-project dev   # http://localhost:8625
```

```text
examples/ebui-example-project/
  src/
    App.vue
    pages/
      ProjectConsole.vue     # 本页预览的源码（骨架 + 三模块挂载）
      mock.js                # 项目 / 阶段 / 任务 / 配额 / 成员模拟数据
      modules/
        ProjectsOverview.vue # 项目总览（KPI + 组合列表）
        SprintPlan.vue       # 进度计划（里程碑 + 任务分解）
        TeamUsage.vue        # 团队用量（额度墙 + 成员明细）
```

## 接入真实业务

- `mock.js` 的 projects / quotas / memberUsage 分别换成项目管理系统、计费系统、租户服务的接口；
- 「标记完成」「释放席位」等操作替换为真实变更接口后，建议补一条审计留痕（参考详情页示例的 AuditTimeline 用法）；
- 阶段 / 任务的状态枚举建议沉淀为业务常量，与状态标签、筛选下拉共用一份。

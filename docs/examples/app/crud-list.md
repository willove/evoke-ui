<script setup>
import MemberLedger from '@example-page/crud-list'
import memberLedgerSource from '@example-page/crud-list?raw'
</script>

# 会员资产台账

一套会员档案的增删改查页，示例里叫「云眠会员」。左侧导航直接按会员分群过滤（全部会员、铂金 / 黄金 / 普通会员、按账户状态），内容区在表格视图与等级看板之间切换；新建、编辑、删除、批量启用、导入导出都接在同一个工作区里。

<a class="bd-live-link" href="/examples/live/crud-list">在全屏示例中心打开「会员资产台账」</a>

## 在线预览

- 点左侧的「铂金会员」「黄金会员」或某个账户状态，表格回到第一页、只显示这个分群；导航项上的数字是各分群的人数，「待审核」一项带红点；
- 「表格视图 / 等级看板」切换：看板按铂金、黄金、普通三列排布全部会员卡片；
- 工具条右侧三个入口：显示挂件、显示列（勾选要显示的列）、筛选会员（关键词、部门）；
- 点一行或一张卡片，右侧面板显示会员档案，底部可以删除、禁用或审核启用、编辑档案；
- 勾选多行后出现批量条：批量启用、批量删除（删除前二次确认）；
- 「导入 / 导出」弹窗：模拟导入 3 位会员，或按当前筛选结果导出 CSV。

<DocExample :code="memberLedgerSource">
  <MemberLedger />
</DocExample>

## 组件构成

| 组件 | 在本场景中的角色 |
| --- | --- |
| [AppShell](/components/app-shell) | 应用壳：按分群过滤的侧栏导航（带人数与待审核红点）、账户区、顶栏主操作「新建会员」 |
| [DataWorkspace](/components/data-workspace) | 任务页骨架：页头、挂件区、视图切换、工具入口、筛选条、批量条、表格与右侧面板 |
| [Widget](/components/widget) | 四个挂件：会员总数、VIP 会员、储值余额合计、各部门负责会员分布 |
| [Board](/components/board) + [BoardCard](/components/board-card) | 等级看板：铂金 / 黄金 / 普通三列 |
| DataTable | 会员表：多选、前端分页、插槽列（等级标签、负责团队、余额、状态），操作列「编辑」 |
| Chart | 「各部门负责会员分布」挂件里的图表 |
| Segmented | 表格 / 看板切换，按账户状态快筛 |
| Popover + Input + CheckboxGroup / RadioGroup | 显示挂件、显示列、筛选会员 |
| Dialog + Input / Select / RadioGroup | 新建与编辑共用的弹窗表单 |
| Popconfirm | 删除单个会员、批量删除前确认 |
| CommandPalette | `⌘K` 命令面板：新建会员档案、只看某个分群、切换视图 |
| EmptyState | 筛选无结果、空数据、加载失败三种占位 |

## 关键实现说明

**数据一次取回，筛选与分页在前端做**。挂载时调一次 `fetchMembers`，之后关键词、等级、状态、部门与分页都是派生值。换成服务端分页时，把这些筛选条件作为参数传给 `fetchMembers` 即可，页面结构不用动：

```js
const filteredMembers = computed(() => {
  const q = keyword.value.trim().toLowerCase()
  return allMembers.value.filter((m) => {
    const hitQ = !q || `${m.name} ${m.phone} ${m.email} ${m.owner}`.toLowerCase().includes(q)
    const hitLevel = levelFilter.value === 'all' || m.level === levelFilter.value
    const hitStatus = statusFilter.value === 'all' || m.status === statusFilter.value
    const hitDept = deptFilter.value === 'all' || m.dept === deptFilter.value
    return hitQ && hitLevel && hitStatus && hitDept
  })
})
```

**可见列只存 prop 数组**。列设置保存的是「按显示顺序的 prop 数组」，渲染时映射回完整的列配置，插槽与对齐方式不会丢：

```js
const displayedColumns = computed(() => allColumns.filter((c) => visibleCols.value.includes(c.prop)))
```

**新建与编辑共用一个表单**。`editing` 为空是新建；编辑时把这一行回填进表单再打开弹窗：

```js
function openEdit(member) {
  editing.value = member
  Object.assign(form, { name: member.name, level: member.level, status: member.status /* 其余字段同理 */ })
  formVisible.value = true
}
```

## 本地运行

```bash
pnpm example:ebui-crud-list   # 启动后打开 http://localhost:8622/app.html
```

```text
examples/ebui-example-crud-list/
  app.html                    # 1.0 新版页面入口（index.html 是 0.x 旧版的标准 CRUD 列表）
  src/
    app-main.js
    pages/
      app/
        CrudListPage.vue       # 本页预览的源码
      mock.js                # 会员数据的内存模拟：fetch / create / update / remove / import（新旧两版共用）
```

## 接入真实业务

- 把 `mock.js` 的 `fetchMembers / createMember / updateMember / removeMembers / importMembers` 换成 HTTP 请求，签名不变，页面代码不用改；
- 「模拟导入」换成上传文件后调用导入接口，导出 CSV 可以移到服务端生成；
- 删除与批量删除接真实接口前，建议保留二次确认并在成功后刷新当前页。

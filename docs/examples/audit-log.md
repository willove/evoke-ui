<script setup>
import AuditLog from '../../packages/evoke-business-ui/contracts/skeletons/audit-log.vue'
import auditLogSource from '../../packages/evoke-business-ui/contracts/skeletons/audit-log.vue?raw'
</script>

# 操作审计日志

关键配置与权限变更的审计页：两块总览挂件 + 一组类型筛选 + 按时间倒序的审计时间线，有字段级 diff 时允许展开查看变更前后值。本页直接渲染业务配方 `audit-log@1.1.0` 的骨架源码，用来验证配方对工作区四态、筛选与空态的覆盖。

<a class="bd-live-link" href="/examples/live/audit-log">在全屏实时预览中打开配方骨架「操作审计日志」</a>

## 在线预览

试试：切换「高风险 / 配置」核对权限变更与配置调整的记录明细，确认上方统计挂件与列表筛选互不干扰；展开首条高风险记录查看「导出客户列表」「查看毛利」等权限点的变更前后值，或点击「刷新」重新加载审计数据。

<DocExample :code="auditLogSource">
  <AuditLog />
</DocExample>

## 组件构成

| 组件 | 在本场景中的角色 |
| --- | --- |
| DataWorkspace | 页面结构、四态、筛选行与空态出口 |
| Widget | 审计事件总数与高风险操作数两块挂件 |
| Segmented | 按操作类型（全部 / 高风险 / 配置 / 登录）筛选 |
| AuditTimeline | 按时间倒序记录操作者、动作、时间与字段级 diff |
| EmptyState | 筛选无结果与整体无记录的差异化空态 |
| Button | 页头刷新与空态下一步 |

## 配方约定

- 配方：`packages/evoke-business-ui/contracts/recipes/audit-log.json`
- 骨架：`packages/evoke-business-ui/contracts/skeletons/audit-log.vue`
- 参考页：`docs/components/audit-timeline.md`
- 数据形态：`records: Array<{ id, operator, action, createdAt, detail?, category?, diff? }>`、`scope`
- 状态矩阵：`default / loading / empty / error`

## 关键实现说明

**每条记录至少要有操作者、动作与时间**。`AuditTimeline` 的 `operator / user` 都缺省时显示「系统」，时间放轴对侧；`detail` 承载简短说明，`diff` 仅在确有变更前后值时提供。

**高风险可一眼看到**。挂件统计与筛选共用同一份 `records`，筛选后的条数与高风险数量不会互相矛盾。

**筛选无结果 ≠ 整体无记录**。前者在工作区内给「查看全部记录」出口，后者用工作区 `#empty` 给「前往权限设置」下一步。

## 接入真实业务

- 把 `records` 换成审计接口返回，按时间倒序并保留稳定的 `id`（展开状态按 id 维护）；
- 操作类型改为接口返回的 `category`，筛选值同步扩展；
- `load()` 的 loading / error / empty 由请求结果驱动，保留当前筛选值。

## 本地预览

```bash
pnpm docs:dev      # 打开 /examples/audit-log 或 /examples/live/audit-log
```

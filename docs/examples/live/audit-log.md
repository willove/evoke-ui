<script setup>
// 全屏示例子站点 — 操作审计日志（audit-log 配方骨架，流式页面）
import { ref } from 'vue'
import AuditLog from '../../../packages/evoke-business-ui/contracts/skeletons/audit-log.vue'

const settingsVisible = ref(false)
</script>

<div class="example-live__app--flow">
  <AuditLog
    @open-settings="settingsVisible = true"
  />

  <eb-dialog v-model="settingsVisible" title="审计与权限设置" width="440px">
    <p style="margin: 0; line-height: 1.7; color: var(--eb-text-secondary)">
      审计日志默认记录所有角色与权限变更。如需调整日志保留周期或开启高风险操作二次审批，请联系组织管理员在安全中心配置。
    </p>
    <template #footer>
      <eb-button type="primary" @click="settingsVisible = false">知道了</eb-button>
    </template>
  </eb-dialog>
</div>

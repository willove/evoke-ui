<script setup>
// 全屏示例子站点 — 资料与偏好设置（settings-form 配方骨架，流式页面）
import { onBeforeUnmount, ref } from 'vue'
import { EbMessage } from '@wil-works/evoke-business-ui'
import SettingsForm from '../../../packages/evoke-business-ui/contracts/skeletons/settings-form.vue'

const state = ref('default')
let retryTimer = null

function handleRetry() {
  state.value = 'loading'
  clearTimeout(retryTimer)
  retryTimer = setTimeout(() => {
    state.value = 'default'
    EbMessage.success('账号资料已重新加载')
  }, 450)
}

function handleBack() {
  state.value = 'default'
  EbMessage.info('已返回个人设置')
}

onBeforeUnmount(() => clearTimeout(retryTimer))
</script>

<div class="example-live__app--flow">
  <SettingsForm
    :state="state"
    @back="handleBack"
    @retry="handleRetry"
    @saved="EbMessage.success('个人设置已保存')"
  />
</div>

<script setup>
// 全屏示例子站点 — 移动端 H5（桌面端由 MobileStage 手机 UI 容器封装，真机窄屏自动全宽展示）
import MobileHome from '../../../examples/ebui-example-mobile/src/pages/MobileHome.vue'
</script>

<div class="example-live__phone-stage">
  <MobileStage :status-bar="true" :indicator="false">
    <MobileHome />
  </MobileStage>
</div>

<template>
  <div class="example-standalone">
    <OrderDetailPage />
  </div>
</template>

<script setup>
import OrderDetailPage from './pages/OrderDetailPage.vue'
</script>

<style scoped>
.example-standalone {
  min-height: 100vh;
  box-sizing: border-box;
  padding: var(--eb-space-5) var(--eb-space-6);
  background: var(--eb-page);
}
</style>

<template>
  <div class="mb-standalone">
    <MobileHome />
  </div>
</template>

<script setup>
import MobileHome from './pages/MobileHome.vue'
</script>

<style scoped>
.mb-standalone {
  height: 100dvh;
  background: var(--eb-canvas);
}
</style>

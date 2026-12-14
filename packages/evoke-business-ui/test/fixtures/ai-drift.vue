<template>
  <div class="page">
    <div class="hero">
      <h1>订单管理</h1>
      <p>高效管理您的所有订单</p>
    </div>

    <div class="stat-grid">
      <div v-for="s in stats" :key="s.label" class="stat-card">
        <div class="stat-icon">{{ s.icon }}</div>
        <div class="stat-value">{{ s.value }}</div>
        <div class="stat-label">{{ s.label }}</div>
      </div>
    </div>

    <div class="filter-bar">
      <input v-model="keyword" placeholder="搜索订单" />
      <button class="btn-primary">新建订单</button>
      <button class="btn-primary">批量导出</button>
    </div>

    <div class="order-list">
      <div v-for="o in rows" :key="o.id" class="order-row">
        <span>{{ o.no }}</span>
        <span>{{ o.customer }}</span>
        <span class="status-success">已完成</span>
        <span>{{ o.amount }}</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
const keyword = ref('')
const stats = ref([
  { icon: '📦', value: 128, label: '总订单' },
  { icon: '💰', value: 98, label: '已付款' },
  { icon: '🚚', value: 20, label: '待发货' },
  { icon: '⚠️', value: 10, label: '异常' },
])
const rows = ref([])
</script>

<style scoped>
.page {
  padding: 18px 26px;
  background: #f7f8fa;
}
.hero {
  padding: 32px 20px;
  margin-bottom: 22px;
  border-radius: 16px;
  background: linear-gradient(135deg, #6366f1 0%, #a855f7 100%);
  box-shadow: 0 10px 30px rgba(99, 102, 241, 0.25);
  color: #fff;
}
.hero h1 { font-size: 28px; font-weight: 700; }
.hero p { font-size: 15px; opacity: 0.9; }
.stat-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 7px;
  margin-bottom: 20px;
}
.stat-card {
  padding: 15px;
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.06);
}
.stat-icon { width: 36px; height: 36px; border-radius: 50%; background: #eef2ff; display: flex; align-items: center; justify-content: center; }
.stat-value { font-size: 28px; font-weight: 700; color: #111827; }
.stat-label { font-size: 13px; color: #6b7280; }
.filter-bar { display: flex; gap: 10px; margin-bottom: 16px; }
.btn-primary { height: 38px; padding: 0 18px; border-radius: 8px; background: #6366f1; color: #fff; }
.order-list { background: #fff; border-radius: 12px; padding: 8px; }
.order-row { display: flex; gap: 12px; padding: 14px 10px; border-bottom: 1px solid #e5e7eb; }
.status-success { color: #16a34a; }
</style>

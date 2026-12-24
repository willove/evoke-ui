<template>
  <div class="page about-page">
    <eb-card :title="t('pages.about')" :description="t('about.intro')" :hoverable="false" class="about-card">
      <section class="about-section">
        <h4 class="about-sub">{{ t('about.features') }}</h4>
        <ul class="about-list">
          <li v-for="(item, i) in t('about.featureList')" :key="i">
            <eb-icon name="check" :size="14" class="about-check" />
            <span>{{ item }}</span>
          </li>
        </ul>
      </section>

      <section class="about-section">
        <h4 class="about-sub">{{ t('about.stack') }}</h4>
        <div class="about-stack">
          <eb-tag v-for="item in stack" :key="item" size="small">{{ item }}</eb-tag>
        </div>
        <p class="about-version">
          {{ t('about.versionLabel') }}：@wil-works/evoke-business-ui v{{ libVersion }}
        </p>
      </section>
    </eb-card>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import libPkg from '../../../../packages/evoke-business-ui/package.json'
import chartsPkg from '../../../../packages/evoke-charts/package.json'
import scaffoldPkg from '../../package.json'
import { useSettings } from '../settings'

const { t } = useSettings()
const libVersion = computed(() => libPkg.version)
const stack = computed(() => [
  'Vue 3',
  'Vite 8',
  'vue-router 4',
  `@wil-works/evoke-business-ui ${libPkg.version}`,
  `@wil-works/evoke-charts ${chartsPkg.version}`,
  `@wil-works/ebui-admin-scaffold ${scaffoldPkg.version}`,
  'pnpm workspace',
])
</script>

<style scoped>
.about-card {
  max-width: 960px;
}
.about-section + .about-section {
  margin-top: var(--eb-space-5);
}
.about-sub {
  margin: 0 0 var(--eb-space-3);
  font-size: var(--eb-font-size-base);
  font-weight: var(--eb-font-weight-semibold);
  color: var(--eb-text-color-primary);
}
.about-list {
  margin: 0;
  padding: 0;
  list-style: none;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 340px), 1fr));
  gap: var(--eb-space-3);
}
.about-list li {
  display: flex;
  align-items: flex-start;
  gap: var(--eb-space-2);
  color: var(--eb-text-color-regular);
  font-size: var(--eb-font-size-sm);
  line-height: 1.6;
}
.about-check {
  margin-top: 3px;
  color: var(--eb-color-success);
  flex-shrink: 0;
}
.about-stack {
  display: flex;
  flex-wrap: wrap;
  gap: var(--eb-space-2);
}
.about-version {
  margin: var(--eb-space-3) 0 0;
  font-size: var(--eb-font-size-xs);
  color: var(--eb-text-color-secondary);
}
</style>

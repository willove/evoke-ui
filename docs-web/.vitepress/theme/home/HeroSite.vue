<script setup>
/**
 * HeroSite — 首屏舞台里那间「用 Evoke UI 拼出来的官网」
 * 一个虚构产品 Lumen 的落地页首屏，全部由库内组件与令牌拼成；
 * 外层控制台换的是 html 令牌，所以它和外面这个官网一起换装。
 * 组件数口径（标题栏「N 个组件拼成」）：Button / Icon / Alert / Card / Tag / Statistic / LogoCloud / Bento
 */
const clients = ['栖云智造', '白泽数据', '拾贝科技', '南杉资本', '远山出行']

const bars = [38, 58, 46, 72, 55, 86, 66, 94]

const modules = [
  { title: '模板市场', desc: '两百套版式，换一种气质只要一下。', tone: 'primary', span: 2 },
  { title: '组件搭积木', desc: '像搭积木一样拼页面。' },
  { title: '一键发布', desc: '全球加速，秒级生效。' },
]
</script>

<template>
  <div class="hs">
    <div class="hs-nav">
      <span class="hs-logo">
        <i class="hs-logo__mark" aria-hidden="true"><EvIcon name="flashlight-fill" :size="13" /></i>
        Lumen
      </span>
      <nav class="hs-links" aria-label="示例站导航">
        <span>产品</span><span>模板</span><span>定价</span><span>博客</span>
      </nav>
      <div class="hs-actions">
        <EvButton size="small" variant="ghost">登录</EvButton>
        <EvButton size="small" pill icon-right="arrow-right">免费试用</EvButton>
      </div>
    </div>

    <div class="hs-hero">
      <div class="hs-copy">
        <EvAlert pill icon="flashlight-line">
          <span>Lumen 2.0 现已发布</span>
          <template #action><span class="hs-alert-link">查看</span><EvIcon name="arrow-right" :size="13" /></template>
        </EvAlert>
        <h3 class="hs-title">把好想法，<br />做成好作品</h3>
        <p class="hs-desc">写作、设计与发布，在同一个工作台完成。</p>
        <div class="hs-cta">
          <EvButton pill icon-right="arrow-right">开始创作</EvButton>
          <EvButton variant="outline">观看演示</EvButton>
        </div>
      </div>

      <div class="hs-visual">
        <EvCard class="hs-panel">
          <div class="hs-panel__head">
            <span class="hs-panel__title">本周阅读</span>
            <EvTag tone="success" size="small" icon="arrow-up">12.4%</EvTag>
          </div>
          <div class="hs-panel__bars" aria-hidden="true">
            <span v-for="(h, i) in bars" :key="i" class="hs-panel__bar" :style="{ height: h + '%' }"></span>
          </div>
          <div class="hs-panel__foot">
            <EvStatistic value="2,418" label="阅读量" />
            <EvStatistic value="326" label="新订阅" />
          </div>
        </EvCard>
        <div class="hs-chip">
          <EvTag tone="primary" size="small" icon="check-line">已发布 · 自动同步</EvTag>
        </div>
      </div>
    </div>

    <div class="hs-logos">
      <EvLogoCloud title="这些团队的官网跑在 Lumen 上" :items="clients" />
    </div>

    <div class="hs-bento">
      <EvBento :columns="4" dense :items="modules" />
    </div>
  </div>
</template>

<style scoped>
.hs {
  background: var(--ev-bg-page);
  color: var(--ev-text-primary);
}

/* ─── 站点导航 ─── */
.hs-nav {
  display: flex;
  align-items: center;
  gap: var(--ev-space-8);
  height: 56px;
  padding: 0 var(--ev-space-8);
  border-bottom: 1px solid var(--ev-border-color-light);
}

.hs-logo {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: var(--ev-font-size-md);
  font-weight: var(--ev-display-weight-strong);
  letter-spacing: var(--ev-display-letter-spacing);
}

.hs-logo__mark {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border-radius: var(--ev-radius-sm);
  background: var(--ev-color-primary);
  color: #fff;
}

.hs-links {
  display: flex;
  flex: 1;
  gap: var(--ev-space-2);
}

.hs-links span {
  padding: 4px 10px;
  font-size: var(--ev-font-size-sm);
  color: var(--ev-text-secondary);
}

.hs-actions {
  display: flex;
  align-items: center;
  gap: var(--ev-space-2);
}

/* ─── 首屏 ─── */
.hs-hero {
  display: grid;
  grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
  align-items: center;
  gap: var(--ev-space-12);
  padding: var(--ev-space-10) var(--ev-space-8) var(--ev-space-8);
}

.hs-alert-link {
  margin-right: 2px;
}

.hs-title {
  margin: var(--ev-space-5) 0 0;
  font-size: 38px;
  font-weight: var(--ev-display-weight-strong);
  letter-spacing: var(--ev-display-letter-spacing);
  line-height: 1.2;
}

.hs-desc {
  margin: var(--ev-space-3) 0 0;
  font-size: var(--ev-font-size-md);
  line-height: 1.75;
  color: var(--ev-text-secondary);
}

.hs-cta {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ev-space-3);
  margin-top: var(--ev-space-6);
}

.hs-visual {
  position: relative;
  padding: var(--ev-space-2) var(--ev-space-3) 0 var(--ev-space-4);
}

.hs-panel {
  box-shadow: var(--ev-shadow-3);
}

.hs-panel__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: var(--ev-space-4);
}

.hs-panel__title {
  font-size: var(--ev-font-size-sm);
  font-weight: var(--ev-font-weight-medium);
  color: var(--ev-text-secondary);
}

.hs-panel__bars {
  display: flex;
  align-items: flex-end;
  gap: 8px;
  height: 88px;
  margin-bottom: var(--ev-space-4);
}

.hs-panel__bar {
  flex: 1;
  border-radius: var(--ev-radius-sm) var(--ev-radius-sm) 2px 2px;
  background: linear-gradient(180deg, var(--ev-color-primary-light-5), var(--ev-color-primary));
}

.hs-panel__foot {
  display: flex;
  justify-content: space-between;
  gap: var(--ev-space-4);
}

.hs-chip {
  position: absolute;
  top: -14px;
  right: var(--ev-space-3);
  padding: 6px;
  border: 1px solid var(--ev-border-color-light);
  border-radius: var(--ev-radius-full);
  background: var(--ev-bg-container);
  box-shadow: var(--ev-shadow-2);
  transform: rotate(3deg);
}

/* ─── 品牌墙 ─── */
.hs-logos {
  padding: 0 var(--ev-space-8);
}

.hs-logos :deep(.ev-logo-cloud__title) {
  margin-bottom: var(--ev-space-2);
  text-align: left;
  letter-spacing: 0.02em;
  font-size: var(--ev-font-size-xs);
}

.hs-logos :deep(.ev-logo-cloud__grid) {
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: var(--ev-space-3);
}

.hs-logos :deep(.ev-logo-cloud__item) {
  padding: 6px 8px;
  color: var(--ev-text-secondary);
  background: transparent;
}

.hs-logos :deep(.ev-logo-cloud__item):hover {
  color: var(--ev-text-secondary);
  background: transparent;
}

.hs-logos :deep(.ev-logo-cloud__label) {
  font-size: var(--ev-font-size-sm);
}

/* ─── 模块分区：被窗口下沿裁掉，页面像还在往下走 ─── */
.hs-bento {
  padding: var(--ev-space-6) var(--ev-space-8) 0;
}

@media (max-width: 1199px) {
  .hs-hero {
    gap: var(--ev-space-8);
  }

  .hs-title {
    font-size: 32px;
  }
}

@media (max-width: 767px) {
  .hs-nav,
  .hs-hero,
  .hs-logos,
  .hs-bento {
    padding-inline: var(--ev-space-4);
  }

  .hs-links,
  .hs-actions .ev-button:first-child {
    display: none;
  }

  .hs-hero {
    grid-template-columns: 1fr;
    gap: var(--ev-space-8);
    padding-top: var(--ev-space-6);
  }

  .hs-title {
    font-size: 28px;
  }

  .hs-visual {
    padding-left: var(--ev-space-2);
  }

  .hs-bento {
    display: none;
  }
}
</style>

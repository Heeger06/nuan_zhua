<script setup>
import { computed } from 'vue';
import { useRoute } from 'vue-router';

const route = useRoute();
const title = computed(() => route.meta.title || '\u529f\u80fd\u6a21\u5757');
</script>

<template>
  <section class="placeholder-view">
    <div class="placeholder-view__panel">
      <p class="placeholder-view__eyebrow">Warm Paw</p>
      <h2>{{ title }}</h2>
      <p>{{ '\u8be5\u529f\u80fd\u9875\u9762\u5c06\u5728\u4e0b\u4e00\u5f00\u53d1\u6b65\u9aa4\u5b8c\u6210\u3002\u5f53\u524d\u5df2\u5b8c\u6210\u767b\u5f55\u3001\u6ce8\u518c\u3001\u8def\u7531\u5b88\u536b\u4e0e\u89d2\u8272\u83dc\u5355\u3002' }}</p>
      <router-link class="placeholder-view__link" to="/">{{ '\u8fd4\u56de\u5de5\u4f5c\u53f0' }}</router-link>
    </div>
  </section>
</template>

<style scoped>
.placeholder-view {
  display: grid;
  min-height: 60vh;
  place-items: center;
}

.placeholder-view__panel {
  width: min(680px, 100%);
  padding: 40px;
  border: 1px solid var(--wp-border);
  border-radius: 20px;
  background: var(--wp-surface);
}

.placeholder-view__eyebrow {
  margin: 0 0 10px;
  color: var(--wp-primary);
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.placeholder-view h2 {
  margin: 0 0 14px;
  color: var(--wp-text);
  font-size: clamp(28px, 4vw, 40px);
}

.placeholder-view p:not(.placeholder-view__eyebrow) {
  margin: 0;
  color: var(--wp-muted);
  font-size: 16px;
  line-height: 1.8;
}

.placeholder-view__link {
  display: inline-flex;
  min-height: 44px;
  align-items: center;
  margin-top: 24px;
  color: var(--wp-primary-strong);
  font-weight: 700;
  text-decoration: none;
}

.placeholder-view__link:hover {
  text-decoration: underline;
}
</style>
<script setup>
import { computed } from 'vue';

import { ROLE_LABELS, ROLES } from '../constants/roles';
import { useUserStore } from '../stores/user';

const userStore = useUserStore();

const eyebrow = '\u4eca\u65e5\u5de5\u4f5c\u53f0';
const greeting = computed(() => {
  return `${'\u4f60\u597d\uff0c'}${userStore.displayName || '\u7528\u6237'}`;
});
const introduction = '\u4ece\u52a8\u7269\u6863\u6848\u3001\u6551\u52a9\u8fdb\u5ea6\u5230\u9886\u517b\u5339\u914d\uff0c\u9009\u62e9\u4e00\u4e2a\u6a21\u5757\u5f00\u59cb\u5de5\u4f5c\u3002';
const roleLabel = computed(() => ROLE_LABELS[userStore.role] || '\u7528\u6237');

const modules = [
  {
    path: '/animals',
    title: '\u52a8\u7269\u6863\u6848',
    description: '\u67e5\u770b\u72b6\u6001\u3001\u67e5\u8be2\u8be6\u60c5\u5e76\u8ddf\u8e2a\u6d41\u6d6a\u52a8\u7269\u6863\u6848\u3002'
  },
  {
    path: '/reports',
    title: '\u4e0a\u62a5\u4e0e\u5ba1\u6838',
    description: '\u63d0\u4ea4\u65b0\u7684\u52a8\u7269\u4e0a\u62a5\uff0c\u6216\u5904\u7406\u5f85\u5ba1\u6838\u8bb0\u5f55\u3002'
  },
  {
    path: '/rescues',
    title: '\u6551\u52a9\u8ffd\u8e2a',
    description: '\u8bb0\u5f55\u6551\u52a9\u9636\u6bb5\u3001\u8d39\u7528\u4e0e\u72b6\u6001\u53d8\u5316\u3002'
  },
  {
    path: '/adoptions',
    title: '\u9886\u517b\u4e0e\u5339\u914d',
    description: '\u63d0\u4ea4\u9886\u517b\u7533\u8bf7\uff0c\u67e5\u770b\u5339\u914d\u5206\u4e0e\u56de\u8bbf\u8fdb\u5ea6\u3002'
  },
  {
    path: '/activities',
    title: '\u5fd7\u613f\u4e0e\u7269\u8d44',
    description: '\u767b\u8bb0\u5fd7\u613f\u62a5\u540d\u3001\u7269\u8d44\u6350\u8d60\u4e0e\u6d88\u8017\u3002'
  },
  {
    path: '/statistics',
    title: '\u6570\u636e\u7edf\u8ba1',
    description: '\u67e5\u770b\u52a8\u7269\u72b6\u6001\u3001\u7269\u79cd\u5206\u5e03\u4e0e\u6708\u5ea6\u8d8b\u52bf\u3002',
    adminOnly: true
  }
];
</script>

<template>
  <section class="home-view">
    <div class="home-hero">
      <div>
        <p class="home-hero__eyebrow">{{ eyebrow }}</p>
        <h2>{{ greeting }}</h2>
        <p class="home-hero__description">{{ introduction }}</p>
      </div>
      <el-tag effect="plain" size="large">{{ roleLabel }}</el-tag>
    </div>

    <div class="module-grid">
      <router-link
        v-for="(item, index) in modules"
        v-show="!item.adminOnly || userStore.role === ROLES.ADMIN"
        :key="item.path"
        :to="item.path"
        class="module-card"
      >
        <span class="module-card__index">{{ String(index + 1).padStart(2, '0') }}</span>
        <h3>{{ item.title }}</h3>
        <p>{{ item.description }}</p>
        <span class="module-card__action">{{ '\u8fdb\u5165\u6a21\u5757' }}</span>
      </router-link>
    </div>

    <div class="home-note">
      <div>
        <p class="home-note__label">{{ '\u5b89\u5168\u63d0\u793a' }}</p>
        <h3>{{ '\u654f\u611f\u64cd\u4f5c\u4f1a\u6821\u9a8c\u5f53\u524d\u8d26\u53f7\u6743\u9650' }}</h3>
      </div>
      <p>{{ '\u82e5\u89d2\u8272\u5df2\u53d1\u751f\u53d8\u66f4\uff0c\u7cfb\u7edf\u4f1a\u8981\u6c42\u91cd\u65b0\u767b\u5f55\u3002' }}</p>
    </div>
  </section>
</template>

<style scoped>
.home-view {
  display: grid;
  gap: 24px;
}

.home-hero {
  display: flex;
  gap: 24px;
  align-items: flex-start;
  justify-content: space-between;
  padding: 28px;
  border: 1px solid var(--wp-border);
  border-radius: 20px;
  background: var(--wp-surface);
}

.home-hero__eyebrow,
.home-note__label {
  margin: 0 0 8px;
  color: var(--wp-primary);
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.home-hero h2 {
  margin: 0;
  color: var(--wp-text);
  font-size: clamp(28px, 4vw, 40px);
  line-height: 1.25;
}

.home-hero__description {
  max-width: 680px;
  margin: 12px 0 0;
  color: var(--wp-muted);
  font-size: 16px;
  line-height: 1.7;
}

.module-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}

.module-card {
  display: flex;
  min-height: 220px;
  flex-direction: column;
  padding: 22px;
  border: 1px solid var(--wp-border);
  border-radius: 18px;
  background: var(--wp-surface);
  color: inherit;
  text-decoration: none;
  transition: border-color 180ms ease, background-color 180ms ease;
}

.module-card:hover {
  border-color: var(--wp-primary);
  background: var(--wp-primary-soft);
}

.module-card__index {
  color: var(--wp-accent);
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.12em;
}

.module-card h3 {
  margin: 32px 0 10px;
  color: var(--wp-text);
  font-size: 20px;
}

.module-card p {
  flex: 1;
  margin: 0;
  color: var(--wp-muted);
  line-height: 1.65;
}

.module-card__action {
  margin-top: 20px;
  color: var(--wp-primary-strong);
  font-weight: 700;
}

.home-note {
  display: flex;
  gap: 24px;
  align-items: center;
  justify-content: space-between;
  padding: 22px 24px;
  border-left: 4px solid var(--wp-accent);
  background: #fffaf1;
}

.home-note h3,
.home-note p {
  margin: 0;
}

.home-note h3 {
  color: var(--wp-text);
  font-size: 16px;
}

.home-note > p {
  max-width: 520px;
  color: var(--wp-muted);
  line-height: 1.6;
}

@media (max-width: 1080px) {
  .module-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 680px) {
  .home-hero,
  .home-note {
    flex-direction: column;
  }

  .module-grid {
    grid-template-columns: 1fr;
  }
}
</style>
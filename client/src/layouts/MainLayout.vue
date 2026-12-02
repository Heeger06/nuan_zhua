<script setup>
import { computed } from 'vue';
import { ElMessage } from 'element-plus/es/components/message/index';
import { ElMessageBox } from 'element-plus/es/components/message-box/index';
import { useRoute, useRouter } from 'vue-router';

import { ROLE_LABELS, ROLES } from '../constants/roles';
import { useUserStore } from '../stores/user';

const route = useRoute();
const router = useRouter();
const userStore = useUserStore();

const commonMenuItems = [
  { path: '/', label: '\u5de5\u4f5c\u53f0' },
  { path: '/animals', label: '\u52a8\u7269\u6863\u6848' },
  { path: '/reports', label: '\u4e0a\u62a5\u4e0e\u5ba1\u6838' },
  { path: '/rescues', label: '\u6551\u52a9\u8ffd\u8e2a' },
  { path: '/adoptions', label: '\u9886\u517b\u4e0e\u5339\u914d' },
  { path: '/activities', label: '\u5fd7\u613f\u4e0e\u7269\u8d44' }
];

const adminMenuItems = [
  { path: '/admin/audits', label: '\u5ba1\u6838\u7ba1\u7406' },
  { path: '/statistics', label: '\u6570\u636e\u7edf\u8ba1' },
  { path: '/admin/users', label: '\u89d2\u8272\u7ba1\u7406' },
  { path: '/admin/releases', label: '\u653e\u5f52\u7ba1\u7406' },
  { path: '/admin/follow-ups', label: '\u56de\u8bbf\u7ba1\u7406' }
];

const menuItems = computed(() => {
  return userStore.role === ROLES.ADMIN
    ? [...commonMenuItems, ...adminMenuItems]
    : commonMenuItems;
});

const currentTitle = computed(() => route.meta.title || '\u5de5\u4f5c\u53f0');
const roleLabel = computed(() => ROLE_LABELS[userStore.role] || '\u7528\u6237');
const nicknameLabel = computed(() => userStore.user?.nickname || userStore.user?.username || '\u7528\u6237');

const writeClipboard = async (text) => {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }

  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  const copied = document.execCommand('copy');
  textarea.remove();

  if (!copied) throw new Error('Copy failed');
};

const copyUserId = async () => {
  const userId = userStore.user?.id;
  if (userId === undefined || userId === null) {
    ElMessage.warning('\u5f53\u524d\u7528\u6237 ID \u4e0d\u53ef\u7528');
    return;
  }

  try {
    await writeClipboard(String(userId));
    ElMessage.success(`\u5df2\u590d\u5236\u7528\u6237 ID\uff1a${userId}`);
  } catch (error) {
    ElMessage.error('\u590d\u5236\u7528\u6237 ID \u5931\u8d25');
  }
};

const handleLogout = async () => {
  try {
    await ElMessageBox.confirm('\u786e\u5b9a\u9000\u51fa\u767b\u5f55\u5417\uff1f', '\u9000\u51fa\u767b\u5f55', {
      confirmButtonText: '\u9000\u51fa',
      cancelButtonText: '\u53d6\u6d88',
      type: 'warning'
    });
  } catch (error) {
    return;
  }

  userStore.logout();
  ElMessage.success('\u5df2\u9000\u51fa\u767b\u5f55');
  await router.replace('/login');
};
</script>

<template>
  <div class="app-shell">
    <aside class="app-sidebar">
      <router-link class="app-brand" to="/" aria-label="Warm Paw home">
        <span class="app-brand__mark">WP</span>
        <span>
          <strong>Warm Paw</strong>
          <small>{{ '\u6d41\u6d6a\u52a8\u7269\u6551\u52a9\u7cfb\u7edf' }}</small>
        </span>
      </router-link>

      <nav class="app-nav" aria-label="Main navigation">
        <el-menu :default-active="route.path" router class="app-menu">
          <el-menu-item v-for="item in menuItems" :key="item.path" :index="item.path">
            {{ item.label }}
          </el-menu-item>
        </el-menu>
      </nav>

      <div class="app-account">
        <button
          type="button"
          class="app-account__identity"
          title="\u70b9\u51fb\u590d\u5236\u7528\u6237 ID"
          :aria-label="`\u590d\u5236\u5f53\u524d\u7528\u6237 ID ${userStore.user?.id ?? ''}`"
          @click="copyUserId"
        >
          <strong>{{ nicknameLabel }}</strong>
          <span>{{ roleLabel }}</span>
          <small>ID: {{ userStore.user?.id ?? '-' }}</small>
        </button>
        <el-button plain @click="handleLogout">{{ '\u9000\u51fa' }}</el-button>
      </div>
    </aside>

    <div class="app-main">
      <header class="app-header">
        <div>
          <p class="app-header__eyebrow">Warm Paw</p>
          <h1>{{ currentTitle }}</h1>
        </div>
        <div class="app-header__account">
          <span>{{ roleLabel }}</span>
          <strong>{{ userStore.displayName }}</strong>
        </div>
      </header>

      <main class="app-content">
        <router-view />
      </main>
    </div>
  </div>
</template>

<style scoped>
.app-shell {
  display: grid;
  grid-template-columns: 248px minmax(0, 1fr);
  min-height: 100vh;
  background: var(--wp-bg);
}

.app-sidebar {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  border-right: 1px solid var(--wp-border);
  background: var(--wp-surface);
}

.app-brand {
  display: flex;
  gap: 12px;
  align-items: center;
  min-height: 88px;
  padding: 20px 22px;
  color: var(--wp-text);
  text-decoration: none;
}

.app-brand__mark {
  display: grid;
  width: 44px;
  height: 44px;
  border-radius: 12px;
  place-items: center;
  background: var(--wp-primary);
  color: #fff;
  font-weight: 800;
  letter-spacing: 0.04em;
}

.app-brand strong,
.app-brand small {
  display: block;
}

.app-brand strong {
  font-size: 16px;
}

.app-brand small {
  margin-top: 3px;
  color: var(--wp-muted);
  font-size: 12px;
}

.app-nav {
  flex: 1;
  padding: 8px 12px;
}

.app-menu {
  border-right: 0;
  background: transparent;
}

.app-menu :deep(.el-menu-item) {
  min-height: 44px;
  margin-bottom: 4px;
  border-radius: 10px;
  color: var(--wp-muted);
}

.app-menu :deep(.el-menu-item.is-active) {
  background: var(--wp-primary-soft);
  color: var(--wp-primary-strong);
  font-weight: 700;
}

.app-account {
  display: flex;
  gap: 12px;
  align-items: center;
  justify-content: space-between;
  padding: 18px 20px;
  border-top: 1px solid var(--wp-border);
}

.app-account__identity {
  min-width: 0;
  flex: 1;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  text-align: left;
  cursor: pointer;
}

.app-account strong,
.app-account span,
.app-account small {
  display: block;
}

.app-account small {
  margin-top: 3px;
  color: var(--wp-primary-strong);
  font-size: 11px;
  font-weight: 700;
}

.app-account__identity:hover small {
  text-decoration: underline;
}

.app-account strong {
  max-width: 120px;
  overflow: hidden;
  color: var(--wp-text);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.app-account span {
  margin-top: 2px;
  color: var(--wp-muted);
  font-size: 12px;
}

.app-main {
  min-width: 0;
}

.app-header {
  display: flex;
  gap: 24px;
  align-items: center;
  justify-content: space-between;
  min-height: 88px;
  padding: 18px 28px;
  border-bottom: 1px solid var(--wp-border);
  background: var(--wp-surface);
}

.app-header__eyebrow {
  margin: 0 0 4px;
  color: var(--wp-primary);
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.app-header h1 {
  margin: 0;
  color: var(--wp-text);
  font-size: 24px;
}

.app-header__account {
  text-align: right;
}

.app-header__account span {
  display: block;
  color: var(--wp-muted);
  font-size: 12px;
}

.app-header__account strong {
  color: var(--wp-text);
}

.app-content {
  padding: 28px;
}

@media (max-width: 820px) {
  .app-shell {
    grid-template-columns: 1fr;
  }

  .app-sidebar {
    min-height: auto;
    border-right: 0;
    border-bottom: 1px solid var(--wp-border);
  }

  .app-brand {
    min-height: 72px;
    padding: 14px 18px;
  }

  .app-nav {
    overflow-x: auto;
    padding: 0 12px 12px;
  }

  .app-menu {
    display: flex;
    min-width: max-content;
  }

  .app-menu :deep(.el-menu-item) {
    margin: 0 4px 0 0;
  }

  .app-account {
    display: flex;
    padding: 14px 18px;
  }

  .app-header {
    min-height: 72px;
    padding: 14px 18px;
  }

  .app-content {
    padding: 18px;
  }
}

/* Responsive containment */
.app-shell {
  width: 100%;
  min-width: 0;
  max-width: 100%;
}

.app-sidebar,
.app-main,
.app-nav {
  min-width: 0;
  max-width: 100%;
}

@media (max-width: 820px) {
  .app-shell {
    width: 100%;
    grid-template-columns: minmax(0, 1fr);
    overflow-x: hidden;
  }

  .app-sidebar {
    width: 100%;
    overflow-x: hidden;
  }

  .app-nav {
    width: 100%;
    overflow-x: auto;
  }

  .app-menu {
    width: max-content;
    min-width: max-content;
  }
}</style>
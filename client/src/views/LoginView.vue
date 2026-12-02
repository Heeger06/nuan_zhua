<script setup>
import { reactive, ref } from 'vue';
import { ElMessage } from 'element-plus/es/components/message/index';
import { useRoute, useRouter } from 'vue-router';

import { useUserStore } from '../stores/user';

const route = useRoute();
const router = useRouter();
const userStore = useUserStore();

const title = '\u767b\u5f55';
const subtitle = '\u7ee7\u7eed\u53c2\u4e0e\u6d41\u6d6a\u52a8\u7269\u6863\u6848\u3001\u6551\u52a9\u4e0e\u9886\u517b\u534f\u4f5c';
const usernameLabel = '\u7528\u6237\u540d';
const passwordLabel = '\u5bc6\u7801';
const brandTitle = '\u6696\u722a\u6d41\u6d6a\u52a8\u7269\u667a\u80fd\u767b\u8bb0\u4e0e\u6551\u52a9\u7cfb\u7edf';
const brandDescription = '\u4ece\u53d1\u73b0\u3001\u6551\u52a9\u5230\u9886\u517b\u4e0e\u56de\u8bbf\uff0c\u8ba9\u6bcf\u4e00\u6b65\u90fd\u6709\u8bb0\u5f55\u3002';
const brandPoints = [
  '\u6863\u6848\u4e0e\u72b6\u6001\u6d41\u8f6c\u6e05\u6670\u53ef\u8ffd',
  '\u6551\u52a9\u8bb0\u5f55\u4e0e\u9886\u517b\u5339\u914d\u96c6\u4e2d\u7ba1\u7406',
  '\u6743\u9650\u5206\u5c42\uff0c\u6545\u969c\u4e0e\u654f\u611f\u64cd\u4f5c\u53ef\u63a7'
];

const formRef = ref();
const loading = ref(false);
const form = reactive({
  username: typeof route.query.username === 'string' ? route.query.username : '',
  password: ''
});

const rules = {
  username: [
    { required: true, message: '\u8bf7\u8f93\u5165\u7528\u6237\u540d', trigger: 'blur' }
  ],
  password: [
    { required: true, message: '\u8bf7\u8f93\u5165\u5bc6\u7801', trigger: 'blur' }
  ]
};

const resolveRedirect = () => {
  const redirect = route.query.redirect;
  return typeof redirect === 'string' && redirect.startsWith('/') && !redirect.startsWith('//')
    ? redirect
    : '/';
};

const handleSubmit = async () => {
  if (loading.value) return;

  try {
    await formRef.value.validate();
  } catch (error) {
    return;
  }

  loading.value = true;
  try {
    await userStore.login(form);
    ElMessage.success('\u767b\u5f55\u6210\u529f');
    await router.replace(resolveRedirect());
  } catch (error) {
    // The request interceptor displays the business error.
  } finally {
    loading.value = false;
  }
};
</script>

<template>
  <main class="auth-page">
    <section class="auth-brand-panel" aria-labelledby="brand-title">
      <div class="auth-brand-panel__top">
        <span class="auth-brand-panel__mark">WP</span>
        <span>Warm Paw</span>
      </div>
      <div>
        <p class="auth-kicker">Animal Rescue Platform</p>
        <h1 id="brand-title">{{ brandTitle }}</h1>
        <p class="auth-brand-panel__description">{{ brandDescription }}</p>
        <ul class="auth-points">
          <li v-for="item in brandPoints" :key="item">{{ item }}</li>
        </ul>
      </div>
      <p class="auth-brand-panel__footnote">{{ '\u8ba9\u5584\u610f\u53ef\u89c1\uff0c\u8ba9\u7167\u62a4\u53ef\u8ffd\u6eaf\u3002' }}</p>
    </section>

    <section class="auth-form-panel" aria-labelledby="login-title">
      <div class="auth-form-card">
        <p class="auth-kicker">{{ '\u6b22\u8fce\u56de\u6765' }}</p>
        <h2 id="login-title">{{ title }}</h2>
        <p class="auth-form-card__subtitle">{{ subtitle }}</p>

        <el-form
          ref="formRef"
          :model="form"
          :rules="rules"
          label-position="top"
          @submit.prevent="handleSubmit"
        >
          <el-form-item :label="usernameLabel" prop="username">
            <el-input
              v-model="form.username"
              size="large"
              autocomplete="username"
              clearable
            />
          </el-form-item>
          <el-form-item :label="passwordLabel" prop="password">
            <el-input
              v-model="form.password"
              size="large"
              type="password"
              autocomplete="current-password"
              show-password
            />
          </el-form-item>
          <el-button
            class="auth-submit"
            type="primary"
            size="large"
            native-type="submit"
            :loading="loading"
          >
            {{ '\u767b\u5f55' }}
          </el-button>
        </el-form>

        <p class="auth-switch">
          {{ '\u8fd8\u6ca1\u6709\u8d26\u53f7\uff1f' }}
          <router-link to="/register">{{ '\u7acb\u5373\u6ce8\u518c' }}</router-link>
        </p>
      </div>
    </section>
  </main>
</template>
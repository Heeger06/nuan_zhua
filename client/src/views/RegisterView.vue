<script setup>
import { reactive, ref } from 'vue';
import { ElMessage } from 'element-plus/es/components/message/index';
import { useRouter } from 'vue-router';

import { useUserStore } from '../stores/user';

const router = useRouter();
const userStore = useUserStore();

const pageTitle = '\u521b\u5efa\u8d26\u53f7';
const pageSubtitle = '\u6ce8\u518c\u540e\u9ed8\u8ba4\u4e3a\u666e\u901a\u7528\u6237\uff0c\u540e\u7eed\u53ef\u7531\u7ba1\u7406\u5458\u8c03\u6574\u89d2\u8272\u3002';
const usernameLabel = '\u7528\u6237\u540d';
const passwordLabel = '\u5bc6\u7801';
const confirmPasswordLabel = '\u786e\u8ba4\u5bc6\u7801';
const nicknameLabel = '\u6635\u79f0';
const phoneLabel = '\u8054\u7cfb\u7535\u8bdd';
const formRef = ref();
const loading = ref(false);
const form = reactive({
  username: '',
  password: '',
  confirmPassword: '',
  nickname: '',
  phone: ''
});

const validateConfirmPassword = (rule, value, callback) => {
  if (!value) {
    callback(new Error('\u8bf7\u518d\u6b21\u8f93\u5165\u5bc6\u7801'));
    return;
  }

  if (value !== form.password) {
    callback(new Error('\u4e24\u6b21\u8f93\u5165\u7684\u5bc6\u7801\u4e0d\u4e00\u81f4'));
    return;
  }

  callback();
};

const rules = {
  username: [
    { required: true, message: '\u8bf7\u8f93\u5165\u7528\u6237\u540d', trigger: 'blur' },
    { max: 50, message: '\u7528\u6237\u540d\u4e0d\u80fd\u8d85\u8fc7 50 \u4e2a\u5b57\u7b26', trigger: 'blur' }
  ],
  password: [
    { required: true, message: '\u8bf7\u8f93\u5165\u5bc6\u7801', trigger: 'blur' },
    { min: 6, message: '\u5bc6\u7801\u81f3\u5c11 6 \u4f4d', trigger: 'blur' }
  ],
  confirmPassword: [
    { validator: validateConfirmPassword, trigger: 'blur' }
  ],
  nickname: [
    { max: 50, message: '\u6635\u79f0\u4e0d\u80fd\u8d85\u8fc7 50 \u4e2a\u5b57\u7b26', trigger: 'blur' }
  ],
  phone: [
    { max: 20, message: '\u8054\u7cfb\u7535\u8bdd\u4e0d\u80fd\u8d85\u8fc7 20 \u4e2a\u5b57\u7b26', trigger: 'blur' }
  ]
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
    const registeredUser = await userStore.register({
      username: form.username,
      password: form.password,
      nickname: form.nickname,
      phone: form.phone
    });
    ElMessage.success({
      message: `\u6ce8\u518c\u6210\u529f\uff0c\u60a8\u7684\u7528\u6237 ID\uff1a${registeredUser.id}`,
      duration: 6000
    });
    await router.replace({ name: 'login', query: { username: form.username } });
  } catch (error) {
    // The request interceptor displays the business error.
  } finally {
    loading.value = false;
  }
};
</script>

<template>
  <main class="auth-page">
    <section class="auth-brand-panel" aria-labelledby="register-brand-title">
      <div class="auth-brand-panel__top">
        <span class="auth-brand-panel__mark">WP</span>
        <span>Warm Paw</span>
      </div>
      <div>
        <p class="auth-kicker">Join the Rescue Network</p>
        <h1 id="register-brand-title">{{ '\u4e00\u4efd\u6863\u6848\uff0c\u4e00\u6b21\u53ca\u65f6\u7684\u5e2e\u52a9\u3002' }}</h1>
        <p class="auth-brand-panel__description">{{ '\u6ce8\u518c\u540e\u53ef\u4e0a\u62a5\u52a8\u7269\u3001\u7533\u8bf7\u9886\u517b\u5e76\u53c2\u4e0e\u5fd7\u613f\u4e0e\u7269\u8d44\u8bb0\u5f55\u3002' }}</p>
      </div>
      <p class="auth-brand-panel__footnote">{{ '\u5efa\u7acb\u53ef\u8ffd\u6eaf\u7684\u6d41\u6d6a\u52a8\u7269\u7167\u62a4\u8bb0\u5f55\u3002' }}</p>
    </section>

    <section class="auth-form-panel" aria-labelledby="register-title">
      <div class="auth-form-card auth-form-card--wide">
        <p class="auth-kicker">{{ '\u52a0\u5165 Warm Paw' }}</p>
        <h2 id="register-title">{{ pageTitle }}</h2>
        <p class="auth-form-card__subtitle">{{ pageSubtitle }}</p>

        <el-form
          ref="formRef"
          :model="form"
          :rules="rules"
          label-position="top"
          @submit.prevent="handleSubmit"
        >
          <el-form-item :label="usernameLabel" prop="username">
            <el-input v-model="form.username" size="large" autocomplete="username" clearable />
          </el-form-item>
          <div class="auth-form-grid">
            <el-form-item :label="passwordLabel" prop="password">
              <el-input
                v-model="form.password"
                size="large"
                type="password"
                autocomplete="new-password"
                show-password
              />
            </el-form-item>
            <el-form-item :label="confirmPasswordLabel" prop="confirmPassword">
              <el-input
                v-model="form.confirmPassword"
                size="large"
                type="password"
                autocomplete="new-password"
                show-password
              />
            </el-form-item>
          </div>
          <div class="auth-form-grid">
            <el-form-item :label="nicknameLabel" prop="nickname">
              <el-input v-model="form.nickname" size="large" autocomplete="nickname" />
            </el-form-item>
            <el-form-item :label="phoneLabel" prop="phone">
              <el-input v-model="form.phone" size="large" autocomplete="tel" />
            </el-form-item>
          </div>
          <el-button
            class="auth-submit"
            type="primary"
            size="large"
            native-type="submit"
            :loading="loading"
          >
            {{ '\u6ce8\u518c' }}
          </el-button>
        </el-form>

        <p class="auth-switch">
          {{ '\u5df2\u6709\u8d26\u53f7\uff1f' }}
          <router-link to="/login">{{ '\u8fd4\u56de\u767b\u5f55' }}</router-link>
        </p>
      </div>
    </section>
  </main>
</template>
<script setup>
import { reactive, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';

import { updateUserRole } from '../api/users';
import { ROLE_LABELS, ROLES } from '../constants/roles';

const labels = {
  pageTitle: '\u89d2\u8272\u7ba1\u7406',
  pageDescription: '\u901a\u8fc7\u7528\u6237 ID \u8c03\u6574 user\u3001volunteer \u6216 admin \u89d2\u8272\u3002',
  userId: '\u7528\u6237 ID',
  userIdPlaceholder: '\u8f93\u5165\u9700\u8981\u8c03\u6574\u7684\u7528\u6237 ID',
  newRole: '\u65b0\u89d2\u8272',
  submit: '\u786e\u8ba4\u53d8\u66f4',
  reset: '\u6e05\u7a7a',
  rules: '\u6743\u9650\u8bf4\u660e',
  userRule: '\u666e\u901a\u7528\u6237\u53ef\u6d4f\u89c8\u3001\u4e0a\u62a5\u548c\u7533\u8bf7\u9886\u517b\u3002',
  volunteerRule: '\u5fd7\u613f\u8005\u53ef\u5f55\u5165\u6551\u52a9\u8bb0\u5f55\u548c\u6d88\u8017\u3002',
  adminRule: '\u7ba1\u7406\u5458\u53ef\u6267\u884c\u5ba1\u6838\u3001\u5ba1\u6279\u3001\u653e\u5f52\u548c\u89d2\u8272\u7ba1\u7406\u3002',
  lastAdminRule: '\u7cfb\u7edf\u4e0d\u5141\u8bb8\u964d\u7ea7\u6700\u540e\u4e00\u4e2a admin\u3002',
  result: '\u89d2\u8272\u53d8\u66f4\u6210\u529f'
};

const formRef = ref();
const loading = ref(false);
const result = ref(null);
const form = reactive({
  userId: null,
  role: ROLES.USER
});

const rules = {
  userId: [
    { required: true, message: '\u8bf7\u8f93\u5165\u7528\u6237 ID', trigger: 'blur' },
    { type: 'number', min: 1, message: 'ID \u5fc5\u987b\u662f\u6b63\u6574\u6570', trigger: 'blur' }
  ],
  role: [{ required: true, message: '\u8bf7\u9009\u62e9\u89d2\u8272', trigger: 'change' }]
};

const roleOptions = Object.values(ROLES);

const submit = async () => {
  try {
    await formRef.value.validate();
  } catch (error) {
    return;
  }

  try {
    await ElMessageBox.confirm(
      `\u786e\u8ba4\u5c06\u7528\u6237 ID ${form.userId} \u7684\u89d2\u8272\u8c03\u6574\u4e3a\u300c${ROLE_LABELS[form.role]}\u300d\u5417\uff1f`,
      '\u89d2\u8272\u53d8\u66f4\u786e\u8ba4',
      { confirmButtonText: '\u786e\u8ba4', cancelButtonText: '\u53d6\u6d88', type: 'warning' }
    );
  } catch (error) {
    return;
  }

  loading.value = true;
  try {
    const response = await updateUserRole(form.userId, form.role);
    result.value = response.data;
    ElMessage.success(labels.result);
  } catch (error) {
    // The request interceptor displays the business error.
  } finally {
    loading.value = false;
  }
};

const reset = () => {
  form.userId = null;
  form.role = ROLES.USER;
  result.value = null;
  formRef.value?.clearValidate();
};
</script>

<template>
  <section class="role-page">
    <header class="page-heading">
      <div>
        <p class="page-heading__eyebrow">Role Management</p>
        <h2>{{ labels.pageTitle }}</h2>
        <p>{{ labels.pageDescription }}</p>
      </div>
    </header>

    <div class="role-layout">
      <el-card class="form-card" shadow="never">
        <el-alert
          v-if="result"
          class="result-alert"
          type="success"
          :closable="false"
          show-icon
          :title="labels.result"
        >
          <p>{{ '\u7528\u6237 ID' }}：{{ result.id }} &middot; {{ '\u65b0\u89d2\u8272' }}：{{ ROLE_LABELS[result.role] }}</p>
        </el-alert>

        <el-form ref="formRef" :model="form" :rules="rules" label-position="top" @submit.prevent="submit">
          <el-form-item :label="labels.userId" prop="userId">
            <el-input-number v-model="form.userId" :min="1" :max="Number.MAX_SAFE_INTEGER" controls-position="right" class="full-width" :placeholder="labels.userIdPlaceholder" />
          </el-form-item>
          <el-form-item :label="labels.newRole" prop="role">
            <el-select v-model="form.role" class="full-width">
              <el-option v-for="role in roleOptions" :key="role" :label="ROLE_LABELS[role]" :value="role" />
            </el-select>
          </el-form-item>
          <div class="form-actions">
            <el-button type="primary" size="large" native-type="submit" :loading="loading">{{ labels.submit }}</el-button>
            <el-button size="large" plain @click="reset">{{ labels.reset }}</el-button>
          </div>
        </el-form>
      </el-card>

      <el-card class="rules-card" shadow="never">
        <template #header><h3>{{ labels.rules }}</h3></template>
        <ul>
          <li><strong>user</strong><span>{{ labels.userRule }}</span></li>
          <li><strong>volunteer</strong><span>{{ labels.volunteerRule }}</span></li>
          <li><strong>admin</strong><span>{{ labels.adminRule }}</span></li>
        </ul>
        <el-alert type="warning" :closable="false" show-icon :title="labels.lastAdminRule" />
      </el-card>
    </div>
  </section>
</template>

<style scoped>
.role-page {
  display: grid;
  gap: 20px;
}

.page-heading__eyebrow {
  margin: 0 0 6px;
  color: var(--wp-primary);
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.page-heading h2 {
  margin: 0;
  color: var(--wp-text);
  font-size: clamp(26px, 4vw, 36px);
}

.page-heading p:not(.page-heading__eyebrow) {
  margin: 10px 0 0;
  color: var(--wp-muted);
  line-height: 1.65;
}

.role-layout {
  display: grid;
  grid-template-columns: minmax(320px, 0.8fr) minmax(0, 1.2fr);
  gap: 18px;
  align-items: start;
}

.form-card,
.rules-card {
  border: 1px solid var(--wp-border);
  border-radius: 16px;
}

.result-alert {
  margin-bottom: 18px;
}

.full-width {
  width: 100%;
}

.form-actions {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
}

.form-actions :deep(.el-button) {
  min-width: 112px;
  min-height: 44px;
}

.rules-card h3 {
  margin: 0;
  color: var(--wp-text);
  font-size: 18px;
}

.rules-card ul {
  display: grid;
  gap: 16px;
  margin: 0 0 20px;
  padding: 0;
  list-style: none;
}

.rules-card li {
  display: grid;
  gap: 5px;
  padding-left: 14px;
  border-left: 3px solid var(--wp-primary);
}

.rules-card strong {
  color: var(--wp-text);
}

.rules-card span {
  color: var(--wp-muted);
  line-height: 1.6;
}

@media (max-width: 900px) {
  .role-layout {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 560px) {
  .form-actions {
    flex-direction: column;
  }

  .form-actions :deep(.el-button) {
    width: 100%;
    margin-left: 0;
  }
}
</style>
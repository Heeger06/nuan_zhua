<script setup>
import { computed, nextTick, onMounted, reactive, ref } from 'vue';
import { useRoute } from 'vue-router';
import { ElMessage } from 'element-plus/es/components/message/index';
import { ElMessageBox } from 'element-plus/es/components/message-box/index';

import { auditAnimal, getAnimals, reportAnimal } from '../api/animals';
import { uploadImage } from '../api/upload';
import {
  ANIMAL_AGE_STAGE_OPTIONS,
  ANIMAL_CARE_LEVEL_OPTIONS,
  ANIMAL_GENDER_OPTIONS,
  ANIMAL_SPECIES,
  ANIMAL_SPECIES_OPTIONS,
  ANIMAL_STATUS,
  ANIMAL_STATUS_TAG_TYPE
} from '../constants/animals';
import { ROLES } from '../constants/roles';
import { ALLOWED_IMAGE_TYPES, IMAGE_ACCEPT, MAX_IMAGE_SIZE } from '../constants/upload';
import { useUserStore } from '../stores/user';
import { formatDateTime } from '../utils/date';

const route = useRoute();
const userStore = useUserStore();
const isAdmin = computed(() => userStore.role === ROLES.ADMIN);

const labels = {
  reportTab: '\u63d0\u4ea4\u4e0a\u62a5',
  auditTab: '\u5f85\u5ba1\u6838\u5217\u8868',
  pageTitle: '\u4e0a\u62a5\u4e0e\u5ba1\u6838',
  pageDescription: '\u516c\u5f00\u767b\u8bb0\u65b0\u53d1\u73b0\u7684\u6d41\u6d6a\u52a8\u7269\uff0c\u7531\u7ba1\u7406\u5458\u5b8c\u6210\u5ba1\u6838\u3002',
  code: '\u7f16\u53f7',
  status: '\u72b6\u6001',
  createdAt: '\u5165\u6863\u65f6\u95f4',
  actions: '\u64cd\u4f5c',
  name: '\u52a8\u7269\u540d\u79f0',
  species: '\u7269\u79cd',
  breed: '\u54c1\u79cd',
  gender: '\u6027\u522b',
  ageStage: '\u5e74\u9f84\u9636\u6bb5',
  color: '\u6bdb\u8272',
  neutered: '\u662f\u5426\u7edd\u80b2',
  vaccinated: '\u662f\u5426\u63a5\u79cd',
  healthStatus: '\u5065\u5eb7\u72b6\u51b5',
  careLevel: '\u7167\u62a4\u96be\u5ea6',
  foundLocation: '\u53d1\u73b0\u5730\u70b9',
  description: '\u8be6\u7ec6\u63cf\u8ff0',
  image: '\u52a8\u7269\u7167\u7247',
  submit: '\u63d0\u4ea4\u4e0a\u62a5',
  reset: '\u6e05\u7a7a\u8868\u5355',
  upload: '\u9009\u62e9\u56fe\u7247',
  replace: '\u66f4\u6362\u56fe\u7247',
  remove: '\u79fb\u9664',
  uploadHint: '\u652f\u6301 JPG/PNG/WebP\uff0c\u6700\u5927 5MB',
  reportSuccess: '\u4e0a\u62a5\u63d0\u4ea4\u6210\u529f',
  pendingEmpty: '\u6682\u65e0\u5f85\u5ba1\u6838\u6863\u6848',
  approve: '\u901a\u8fc7',
  reject: '\u9a73\u56de',
  review: '\u5ba1\u6838\u6863\u6848',
  targetStatus: '\u901a\u8fc7\u540e\u72b6\u6001',
  rejectReason: '\u9a73\u56de\u539f\u56e0',
  confirm: '\u786e\u8ba4\u63d0\u4ea4',
  cancel: '\u53d6\u6d88'
};

const createReportForm = () => ({
  name: '',
  species: ANIMAL_SPECIES.CAT,
  breed: '\u4e2d\u534e\u7530\u56ed',
  gender: '\u672a\u77e5',
  age_stage: '\u6210\u5e74',
  color: '',
  neutered: false,
  vaccinated: false,
  health_status: '\u826f\u597d',
  care_level: '\u9002\u4e2d',
  found_location: '',
  description: '',
  image_url: ''
});

const formRef = ref();
const form = reactive(createReportForm());
const submitting = ref(false);
const uploading = ref(false);
const activeTab = ref(route.path === '/admin/audits' ? 'audit' : 'report');
const createdReport = ref(null);

const rules = {
  name: [{ required: true, message: '\u8bf7\u8f93\u5165\u52a8\u7269\u540d\u79f0', trigger: 'blur' }],
  species: [{ required: true, message: '\u8bf7\u9009\u62e9\u7269\u79cd', trigger: 'change' }],
  found_location: [{ required: true, message: '\u8bf7\u8f93\u5165\u53d1\u73b0\u5730\u70b9', trigger: 'blur' }]
};

const resetForm = async () => {
  Object.assign(form, createReportForm());
  await nextTick();
  formRef.value?.clearValidate();
};

const beforeUpload = (file) => {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    ElMessage.warning('\u4ec5\u652f\u6301 JPG/PNG/WebP \u56fe\u7247');
    return false;
  }

  if (file.size > MAX_IMAGE_SIZE) {
    ElMessage.warning('\u56fe\u7247\u4e0d\u80fd\u8d85\u8fc7 5MB');
    return false;
  }

  return true;
};

const handleUpload = async (options) => {
  uploading.value = true;
  try {
    const response = await uploadImage(options.file);
    form.image_url = response.data.url;
    options.onSuccess(response);
    ElMessage.success('\u56fe\u7247\u4e0a\u4f20\u6210\u529f');
  } catch (error) {
    options.onError(error);
  } finally {
    uploading.value = false;
  }
};

const submitReport = async () => {
  try {
    await formRef.value.validate();
  } catch (error) {
    return;
  }

  submitting.value = true;
  let force = false;

  try {
    while (true) {
      try {
        const response = await reportAnimal({ ...form, force });
        createdReport.value = response.data;
        ElMessage.success(labels.reportSuccess);
        await resetForm();
        if (isAdmin.value) await loadAudits();
        return;
      } catch (error) {
        const responseBody = error.response?.data;
        if (!force && responseBody?.code === 40901 && responseBody.message?.includes('force=true')) {
          try {
            await ElMessageBox.confirm(
              '\u68c0\u6d4b\u5230\u7591\u4f3c\u91cd\u590d\u4e0a\u62a5\uff0c\u662f\u5426\u786e\u8ba4\u4ecd\u8981\u63d0\u4ea4\uff1f',
              '\u91cd\u590d\u4e0a\u62a5\u786e\u8ba4',
              { confirmButtonText: '\u786e\u8ba4\u63d0\u4ea4', cancelButtonText: '\u53d6\u6d88', type: 'warning' }
            );
            force = true;
            continue;
          } catch (confirmError) {
            return;
          }
        }
        return;
      }
    }
  } finally {
    submitting.value = false;
  }
};

const auditRows = ref([]);
const auditLoading = ref(false);
const auditPage = ref(1);
const auditPageSize = ref(10);
const auditTotal = ref(0);

const loadAudits = async () => {
  if (!isAdmin.value) return;
  auditLoading.value = true;
  try {
    const response = await getAnimals({
      status: ANIMAL_STATUS.PENDING_AUDIT,
      page: auditPage.value,
      pageSize: auditPageSize.value
    });
    auditRows.value = response.data.list;
    auditTotal.value = response.data.total;
  } catch (error) {
    auditRows.value = [];
    auditTotal.value = 0;
  } finally {
    auditLoading.value = false;
  }
};

const auditPageChange = (pageNumber) => {
  auditPage.value = pageNumber;
  loadAudits();
};

const reviewDialogVisible = ref(false);
const reviewSubmitting = ref(false);
const reviewAnimal = ref(null);
const reviewForm = reactive({
  action: 'approve',
  target_status: ANIMAL_STATUS.PENDING_RESCUE,
  reject_reason: ''
});

const reviewTitle = computed(() => {
  return reviewForm.action === 'approve' ? '\u786e\u8ba4\u5ba1\u6838\u901a\u8fc7' : '\u786e\u8ba4\u9a73\u56de\u6863\u6848';
});

const statusTagType = (status) => ANIMAL_STATUS_TAG_TYPE[status] || 'info';

const openReview = (animal, action) => {
  reviewAnimal.value = animal;
  reviewForm.action = action;
  reviewForm.target_status = ANIMAL_STATUS.PENDING_RESCUE;
  reviewForm.reject_reason = '';
  reviewDialogVisible.value = true;
};

const submitReview = async () => {
  if (reviewForm.action === 'reject' && !reviewForm.reject_reason.trim()) {
    ElMessage.warning('\u8bf7\u586b\u5199\u9a73\u56de\u539f\u56e0');
    return;
  }

  const actionText = reviewForm.action === 'approve' ? '\u901a\u8fc7' : '\u9a73\u56de';
  try {
    await ElMessageBox.confirm(
      `\u786e\u8ba4${actionText}\u6863\u6848\u300c${reviewAnimal.value.name}\u300d\u5417\uff1f`,
      '\u4e8c\u6b21\u786e\u8ba4',
      { confirmButtonText: '\u786e\u8ba4', cancelButtonText: '\u53d6\u6d88', type: 'warning' }
    );
  } catch (error) {
    return;
  }

  reviewSubmitting.value = true;
  try {
    const payload = reviewForm.action === 'approve'
      ? { action: 'approve', targetStatus: reviewForm.target_status }
      : { action: 'reject', reject_reason: reviewForm.reject_reason.trim() };
    await auditAnimal(reviewAnimal.value.id, payload);
    ElMessage.success('\u5ba1\u6838\u5b8c\u6210');
    reviewDialogVisible.value = false;
    await loadAudits();
  } catch (error) {
    // The request interceptor displays the business error.
  } finally {
    reviewSubmitting.value = false;
  }
};

onMounted(() => {
  if (isAdmin.value) loadAudits();
});
</script>

<template>
  <section class="report-page">
    <header class="page-heading">
      <div>
        <p class="page-heading__eyebrow">Report &amp; Review</p>
        <h2>{{ labels.pageTitle }}</h2>
        <p>{{ labels.pageDescription }}</p>
      </div>
    </header>

    <el-tabs v-model="activeTab" class="report-tabs">
      <el-tab-pane :label="labels.reportTab" name="report">
        <el-alert
          v-if="createdReport"
          class="created-alert"
          type="success"
          :closable="false"
          show-icon
          :title="labels.reportSuccess"
        >
          <p>{{ '\u7f16\u53f7' }}：{{ createdReport.code }}，{{ '\u72b6\u6001' }}：{{ createdReport.status }}</p>
        </el-alert>

        <el-card class="form-card" shadow="never">
          <el-form ref="formRef" :model="form" :rules="rules" label-position="top" @submit.prevent="submitReport">
            <div class="form-grid">
              <el-form-item :label="labels.name" prop="name">
                <el-input v-model="form.name" maxlength="50" show-word-limit />
              </el-form-item>
              <el-form-item :label="labels.species" prop="species">
                <el-select v-model="form.species">
                  <el-option v-for="item in ANIMAL_SPECIES_OPTIONS" :key="item" :label="item" :value="item" />
                </el-select>
              </el-form-item>
              <el-form-item :label="labels.breed" prop="breed">
                <el-input v-model="form.breed" maxlength="50" />
              </el-form-item>
              <el-form-item :label="labels.gender" prop="gender">
                <el-select v-model="form.gender">
                  <el-option v-for="item in ANIMAL_GENDER_OPTIONS" :key="item" :label="item" :value="item" />
                </el-select>
              </el-form-item>
              <el-form-item :label="labels.ageStage" prop="age_stage">
                <el-select v-model="form.age_stage">
                  <el-option v-for="item in ANIMAL_AGE_STAGE_OPTIONS" :key="item" :label="item" :value="item" />
                </el-select>
              </el-form-item>
              <el-form-item :label="labels.color" prop="color">
                <el-input v-model="form.color" maxlength="30" />
              </el-form-item>
              <el-form-item :label="labels.healthStatus" prop="health_status">
                <el-input v-model="form.health_status" maxlength="50" />
              </el-form-item>
              <el-form-item :label="labels.careLevel" prop="care_level">
                <el-select v-model="form.care_level">
                  <el-option v-for="item in ANIMAL_CARE_LEVEL_OPTIONS" :key="item" :label="item" :value="item" />
                </el-select>
              </el-form-item>
              <el-form-item :label="labels.foundLocation" prop="found_location" class="span-2">
                <el-input v-model="form.found_location" maxlength="100" show-word-limit />
              </el-form-item>
              <el-form-item :label="labels.neutered" prop="neutered">
                <el-switch v-model="form.neutered" />
              </el-form-item>
              <el-form-item :label="labels.vaccinated" prop="vaccinated">
                <el-switch v-model="form.vaccinated" />
              </el-form-item>
              <el-form-item :label="labels.description" prop="description" class="span-2">
                <el-input v-model="form.description" type="textarea" :rows="4" maxlength="65535" show-word-limit />
              </el-form-item>
              <el-form-item :label="labels.image" class="span-2">
                <div class="upload-block">
                  <div class="upload-actions">
                    <el-upload
                      action="#"
                      :show-file-list="false"
                      :http-request="handleUpload"
                      :before-upload="beforeUpload"
                      :accept="IMAGE_ACCEPT"
                    >
                      <el-button plain :loading="uploading">
                        {{ form.image_url ? labels.replace : labels.upload }}
                      </el-button>
                    </el-upload>
                    <span>{{ labels.uploadHint }}</span>
                  </div>
                  <div v-if="form.image_url" class="image-preview">
                    <img :src="form.image_url" :alt="form.name || labels.image" />
                    <el-button link type="danger" @click="form.image_url = ''">{{ labels.remove }}</el-button>
                  </div>
                </div>
              </el-form-item>
            </div>

            <div class="form-actions">
              <el-button type="primary" size="large" native-type="submit" :loading="submitting">
                {{ labels.submit }}
              </el-button>
              <el-button size="large" plain @click="resetForm">{{ labels.reset }}</el-button>
            </div>
          </el-form>
        </el-card>
      </el-tab-pane>

      <el-tab-pane v-if="isAdmin" :label="labels.auditTab" name="audit">
        <el-card class="audit-card" shadow="never">
          <el-table v-loading="auditLoading" :data="auditRows" row-key="id">
            <el-table-column prop="code" :label="labels.code" min-width="130" />
            <el-table-column prop="name" :label="labels.name" min-width="100" />
            <el-table-column :label="labels.species" min-width="130">
              <template #default="{ row }">{{ row.species }} / {{ row.breed }}</template>
            </el-table-column>
            <el-table-column prop="found_location" :label="labels.foundLocation" min-width="160" show-overflow-tooltip />
            <el-table-column :label="labels.status" width="100">
              <template #default="{ row }">
                <el-tag :type="statusTagType(row.status)">{{ row.status }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column :label="labels.createdAt" min-width="170">
              <template #default="{ row }">{{ formatDateTime(row.created_at) }}</template>
            </el-table-column>
            <el-table-column :label="labels.actions" fixed="right" width="170">
              <template #default="{ row }">
                <el-button type="primary" link @click="openReview(row, 'approve')">{{ labels.approve }}</el-button>
                <el-button type="danger" link @click="openReview(row, 'reject')">{{ labels.reject }}</el-button>
              </template>
            </el-table-column>
          </el-table>

          <el-empty v-if="!auditLoading && auditRows.length === 0" :description="labels.pendingEmpty" />
          <div v-if="auditTotal > 0" class="pagination-row">
            <el-pagination
              :current-page="auditPage"
              :page-size="auditPageSize"
              :total="auditTotal"
              layout="total, prev, pager, next"
              background
              @current-change="auditPageChange"
            />
          </div>
        </el-card>
      </el-tab-pane>
    </el-tabs>

    <el-dialog v-model="reviewDialogVisible" :title="reviewTitle" width="min(520px, 92vw)" destroy-on-close>
      <div v-if="reviewAnimal" class="review-summary">
        <strong>{{ reviewAnimal.name }}</strong>
        <span>{{ reviewAnimal.code }}</span>
        <p>{{ reviewAnimal.found_location }}</p>
      </div>

      <el-form label-position="top">
        <el-form-item v-if="reviewForm.action === 'approve'" :label="labels.targetStatus">
          <el-radio-group v-model="reviewForm.target_status">
            <el-radio :value="ANIMAL_STATUS.PENDING_RESCUE">{{ ANIMAL_STATUS.PENDING_RESCUE }}</el-radio>
            <el-radio :value="ANIMAL_STATUS.ADOPTABLE">{{ ANIMAL_STATUS.ADOPTABLE }}</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item v-else :label="labels.rejectReason" required>
          <el-input v-model="reviewForm.reject_reason" type="textarea" :rows="4" maxlength="255" show-word-limit />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="reviewDialogVisible = false">{{ labels.cancel }}</el-button>
        <el-button :type="reviewForm.action === 'approve' ? 'primary' : 'danger'" :loading="reviewSubmitting" @click="submitReview">
          {{ labels.confirm }}
        </el-button>
      </template>
    </el-dialog>
  </section>
</template>

<style scoped>
.report-page {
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

.report-tabs :deep(.el-tabs__header) {
  margin-bottom: 18px;
}

.created-alert,
.form-card,
.audit-card {
  border: 1px solid var(--wp-border);
  border-radius: 16px;
}

.created-alert {
  margin-bottom: 16px;
}

.form-card :deep(.el-card__body),
.audit-card :deep(.el-card__body) {
  padding: 22px;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 20px;
}

.form-grid :deep(.el-select),
.form-grid :deep(.el-input),
.form-grid :deep(.el-textarea) {
  width: 100%;
}

.span-2 {
  grid-column: 1 / -1;
}

.upload-block {
  display: grid;
  gap: 12px;
}

.upload-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
}

.upload-actions span {
  color: var(--wp-muted);
  font-size: 13px;
}

.image-preview {
  display: flex;
  gap: 12px;
  align-items: flex-start;
}

.image-preview img {
  width: 180px;
  max-width: 100%;
  height: 120px;
  border: 1px solid var(--wp-border);
  border-radius: 12px;
  object-fit: cover;
}

.form-actions {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
  margin-top: 8px;
}

.form-actions :deep(.el-button) {
  min-width: 120px;
  min-height: 44px;
}

.audit-card :deep(.el-table) {
  width: 100%;
}

.pagination-row {
  display: flex;
  justify-content: flex-end;
  margin-top: 18px;
}

.review-summary {
  padding: 14px 16px;
  border-left: 4px solid var(--wp-primary);
  background: var(--wp-primary-soft);
}

.review-summary strong,
.review-summary span,
.review-summary p {
  display: block;
}

.review-summary span {
  margin-top: 3px;
  color: var(--wp-muted);
  font-size: 12px;
}

.review-summary p {
  margin: 8px 0 0;
  color: var(--wp-text);
}

@media (max-width: 760px) {
  .form-grid {
    grid-template-columns: 1fr;
  }

  .span-2 {
    grid-column: auto;
  }

  .form-card :deep(.el-card__body),
  .audit-card :deep(.el-card__body) {
    padding: 16px;
  }

  .form-actions {
    flex-direction: column;
  }

  .form-actions :deep(.el-button) {
    width: 100%;
    margin-left: 0;
  }

  .pagination-row {
    justify-content: flex-start;
    overflow-x: auto;
  }
}
</style>
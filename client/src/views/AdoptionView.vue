<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute } from 'vue-router';
import { ElMessage } from 'element-plus/es/components/message/index';
import { ElMessageBox } from 'element-plus/es/components/message-box/index';

import {
  auditAdoption,
  createAdoption,
  getAdoptions,
  updateAdoptionFollowUp
} from '../api/adoptions';
import { getAnimals } from '../api/animals';
import {
  ADOPTION_AUDIT_STATUS,
  ADOPTION_AUDIT_STATUS_OPTIONS,
  ADOPTION_AUDIT_TAG_TYPE,
  ADOPTION_SORT_OPTIONS,
  FOLLOW_UP_STATUS,
  FOLLOW_UP_STATUS_OPTIONS,
  FOLLOW_UP_TAG_TYPE,
  HOUSING_TYPE_OPTIONS,
  PET_EXPERIENCE_OPTIONS
} from '../constants/adoptions';
import { ANIMAL_STATUS, ANIMAL_STATUS_TAG_TYPE } from '../constants/animals';
import { ROLES } from '../constants/roles';
import { useUserStore } from '../stores/user';
import { formatDateTime } from '../utils/date';

const route = useRoute();
const userStore = useUserStore();
const isAdmin = computed(() => userStore.role === ROLES.ADMIN);

const labels = {
  pageTitle: '\u9886\u517b\u4e0e\u5339\u914d',
  pageDescription: '\u63d0\u4ea4\u9886\u517b\u7533\u8bf7\uff0c\u67e5\u770b\u670d\u52a1\u7aef\u5339\u914d\u8bc4\u5206\uff0c\u5e76\u7531\u7ba1\u7406\u5458\u5b8c\u6210\u5ba1\u6279\u4e0e\u56de\u8bbf\u3002',
  applyTab: '\u7533\u8bf7\u9886\u517b',
  listTabUser: '\u6211\u7684\u7533\u8bf7',
  listTabAdmin: '\u5168\u90e8\u7533\u8bf7',
  animal: '\u9886\u517b\u52a8\u7269',
  applicantName: '\u7533\u8bf7\u4eba\u59d3\u540d',
  contact: '\u8054\u7cfb\u65b9\u5f0f',
  housing: '\u5c45\u4f4f\u73af\u5883',
  experience: '\u517b\u5ba0\u7ecf\u9a8c',
  dailyHours: '\u6bcf\u65e5\u966a\u4f34\u65f6\u95f4',
  submit: '\u63d0\u4ea4\u7533\u8bf7',
  reset: '\u6e05\u7a7a',
  noAdoptable: '\u5f53\u524d\u6ca1\u6709\u53ef\u7533\u8bf7\u9886\u517b\u7684\u52a8\u7269',
  resultTitle: '\u5339\u914d\u7ed3\u679c',
  matchScore: '\u5339\u914d\u5206',
  matchLevel: '\u5339\u914d\u7b49\u7ea7',
  matchReason: '\u5339\u914d\u8bf4\u660e',
  auditStatus: '\u5ba1\u6279\u72b6\u6001',
  followStatus: '\u56de\u8bbf\u72b6\u6001',
  sort: '\u6392\u5e8f',
  filter: '\u7b5b\u9009',
  resetFilter: '\u91cd\u7f6e',
  applicant: '\u7533\u8bf7\u4eba',
  animalInfo: '\u52a8\u7269',
  match: '\u5339\u914d',
  actions: '\u64cd\u4f5c',
  auditDialogTitle: '\u5ba1\u6279\u9886\u517b\u7533\u8bf7',
  auditRemark: '\u5ba1\u6279\u5907\u6ce8',
  followUpAt: '\u56de\u8bbf\u65f6\u95f4',
  approve: '\u901a\u8fc7',
  reject: '\u9a73\u56de',
  confirmAudit: '\u786e\u8ba4\u63d0\u4ea4\u5ba1\u6279',
  followDialogTitle: '\u8bbe\u7f6e\u6216\u66f4\u65b0\u56de\u8bbf',
  followRemark: '\u56de\u8bbf\u5907\u6ce8',
  saveFollow: '\u4fdd\u5b58\u56de\u8bbf',
  close: '\u53d6\u6d88',
  empty: '\u6682\u65e0\u9886\u517b\u7533\u8bf7',
  adoptedWarning: '\u8be5\u52a8\u7269\u5df2\u9886\u517b\uff0c\u5efa\u8bae\u9a73\u56de\u5176\u4f59\u7533\u8bf7',
  matchHint: '\u67e5\u770b\u8bf4\u660e'
};

const adoptableAnimals = ref([]);
const animalsLoading = ref(false);
const applicationFormRef = ref();
const submittingApplication = ref(false);
const applicationResult = ref(null);
const activeTab = ref(route.path === '/admin/follow-ups' || route.query.tab === 'list' ? 'list' : 'apply');

const applicationForm = reactive({
  animal_id: null,
  applicant_name: userStore.displayName,
  contact: '',
  housing_type: '',
  pet_experience: '',
  daily_hours: 2
});

const applicationRules = {
  animal_id: [{ required: true, message: '\u8bf7\u9009\u62e9\u9886\u517b\u52a8\u7269', trigger: 'change' }],
  applicant_name: [{ required: true, message: '\u8bf7\u8f93\u5165\u7533\u8bf7\u4eba\u59d3\u540d', trigger: 'blur' }],
  contact: [{ required: true, message: '\u8bf7\u8f93\u5165\u8054\u7cfb\u65b9\u5f0f', trigger: 'blur' }],
  housing_type: [{ required: true, message: '\u8bf7\u9009\u62e9\u5c45\u4f4f\u73af\u5883', trigger: 'change' }],
  pet_experience: [{ required: true, message: '\u8bf7\u9009\u62e9\u517b\u5ba0\u7ecf\u9a8c', trigger: 'change' }]
};

const selectedAnimal = computed(() => {
  return adoptableAnimals.value.find((animal) => animal.id === applicationForm.animal_id) || null;
});

const animalOptionLabel = (animal) => `${animal.name} \u00b7 ${animal.code} \u00b7 ${animal.care_level}`;

const loadAdoptableAnimals = async () => {
  animalsLoading.value = true;
  try {
    const response = await getAnimals({
      status: ANIMAL_STATUS.ADOPTABLE,
      page: 1,
      pageSize: 50
    });
    adoptableAnimals.value = response.data.list;
  } catch (error) {
    adoptableAnimals.value = [];
  } finally {
    animalsLoading.value = false;
  }
};

const resetApplication = () => {
  applicationForm.animal_id = null;
  applicationForm.applicant_name = userStore.displayName;
  applicationForm.contact = '';
  applicationForm.housing_type = '';
  applicationForm.pet_experience = '';
  applicationForm.daily_hours = 2;
  applicationFormRef.value?.clearValidate();
};

const submitApplication = async () => {
  try {
    await applicationFormRef.value.validate();
  } catch (error) {
    return;
  }

  submittingApplication.value = true;
  try {
    const response = await createAdoption({ ...applicationForm });
    applicationResult.value = response.data;
    ElMessage.success('\u9886\u517b\u7533\u8bf7\u63d0\u4ea4\u6210\u529f');
    resetApplication();
    await Promise.all([loadAdoptableAnimals(), loadAdoptions()]);
  } catch (error) {
    // The request interceptor displays the business error.
  } finally {
    submittingApplication.value = false;
  }
};

const listLoading = ref(false);
const applications = ref([]);
const listTotal = ref(0);
const listPage = ref(1);
const listPageSize = ref(10);
const selectedSortIndex = ref(0);
const filters = reactive({
  audit_status: '',
  follow_up_status: ''
});

const listTabLabel = computed(() => isAdmin.value ? labels.listTabAdmin : labels.listTabUser);

const auditTagType = (status) => ADOPTION_AUDIT_TAG_TYPE[status] || 'info';
const followTagType = (status) => FOLLOW_UP_TAG_TYPE[status] || 'info';
const animalTagType = (status) => ANIMAL_STATUS_TAG_TYPE[status] || 'info';

const loadAdoptions = async () => {
  listLoading.value = true;
  try {
    const params = {
      audit_status: filters.audit_status || undefined,
      follow_up_status: filters.follow_up_status || undefined,
      page: listPage.value,
      pageSize: listPageSize.value
    };

    if (isAdmin.value) {
      const selectedSort = ADOPTION_SORT_OPTIONS[selectedSortIndex.value];
      params.sort = selectedSort.sort;
      params.order = selectedSort.order;
    }

    const response = await getAdoptions(params);
    applications.value = response.data.list;
    listTotal.value = response.data.total;
  } catch (error) {
    applications.value = [];
    listTotal.value = 0;
  } finally {
    listLoading.value = false;
  }
};

const searchApplications = () => {
  listPage.value = 1;
  loadAdoptions();
};

const resetFilters = () => {
  filters.audit_status = '';
  filters.follow_up_status = '';
  selectedSortIndex.value = 0;
  listPage.value = 1;
  loadAdoptions();
};

const handlePageChange = (pageNumber) => {
  listPage.value = pageNumber;
  loadAdoptions();
};

const handleTabChange = (tabName) => {
  if (tabName === 'list') loadAdoptions();
};

const auditDialogVisible = ref(false);
const auditDialogLoading = ref(false);
const auditApplication = ref(null);
const auditForm = reactive({
  action: 'approve',
  audit_remark: '',
  follow_up_at: null
});

const auditDialogTitle = computed(() => {
  return auditForm.action === 'approve' ? '\u5ba1\u6279\u901a\u8fc7' : '\u9a73\u56de\u7533\u8bf7';
});

const openAuditDialog = (application, action) => {
  auditApplication.value = application;
  auditForm.action = action;
  auditForm.audit_remark = '';
  auditForm.follow_up_at = null;
  auditDialogVisible.value = true;
};

const submitAudit = async () => {
  const actionText = auditForm.action === 'approve' ? '\u901a\u8fc7' : '\u9a73\u56de';
  try {
    await ElMessageBox.confirm(
      `\u786e\u8ba4${actionText}\u7533\u8bf7\u4eba\u300c${auditApplication.value.applicant_name}\u300d\u7684\u9886\u517b\u7533\u8bf7\u5417\uff1f`,
      '\u4e8c\u6b21\u786e\u8ba4',
      { confirmButtonText: '\u786e\u8ba4', cancelButtonText: '\u53d6\u6d88', type: 'warning' }
    );
  } catch (error) {
    return;
  }

  auditDialogLoading.value = true;
  try {
    const payload = {
      action: auditForm.action,
      audit_remark: auditForm.audit_remark || undefined
    };
    if (auditForm.action === 'approve' && auditForm.follow_up_at) {
      payload.follow_up_at = auditForm.follow_up_at;
    }
    await auditAdoption(auditApplication.value.id, payload);
    ElMessage.success('\u5ba1\u6279\u5b8c\u6210');
    auditDialogVisible.value = false;
    await loadAdoptions();
  } catch (error) {
    // The request interceptor displays the business error.
  } finally {
    auditDialogLoading.value = false;
  }
};

const followDialogVisible = ref(false);
const followDialogLoading = ref(false);
const followApplication = ref(null);
const followForm = reactive({
  follow_up_status: FOLLOW_UP_STATUS.PENDING,
  follow_up_at: null,
  follow_up_remark: ''
});

const openFollowDialog = (application) => {
  followApplication.value = application;
  followForm.follow_up_status = application.follow_up_status || FOLLOW_UP_STATUS.PENDING;
  followForm.follow_up_at = application.follow_up_at ? new Date(application.follow_up_at) : null;
  followForm.follow_up_remark = application.follow_up_remark || '';
  followDialogVisible.value = true;
};

const submitFollowUp = async () => {
  followDialogLoading.value = true;
  try {
    await updateAdoptionFollowUp(followApplication.value.id, {
      follow_up_status: followForm.follow_up_status,
      follow_up_at: followForm.follow_up_at || undefined,
      follow_up_remark: followForm.follow_up_remark
    });
    ElMessage.success('\u56de\u8bbf\u4fe1\u606f\u5df2\u4fdd\u5b58');
    followDialogVisible.value = false;
    await loadAdoptions();
  } catch (error) {
    // The request interceptor displays the business error.
  } finally {
    followDialogLoading.value = false;
  }
};

onMounted(async () => {
  await Promise.all([loadAdoptableAnimals(), loadAdoptions()]);
});
</script>

<template>
  <section class="adoption-page">
    <header class="page-heading">
      <div>
        <p class="page-heading__eyebrow">Adoption Matching</p>
        <h2>{{ labels.pageTitle }}</h2>
        <p>{{ labels.pageDescription }}</p>
      </div>
    </header>

    <el-tabs v-model="activeTab" @tab-change="handleTabChange">
      <el-tab-pane :label="labels.applyTab" name="apply">
        <el-alert
          v-if="applicationResult"
          class="result-alert"
          type="success"
          :closable="false"
          show-icon
          :title="labels.resultTitle"
        >
          <div class="match-result">
            <strong>{{ applicationResult.match_score }}</strong>
            <el-tag type="success" effect="dark">{{ applicationResult.match_level }}</el-tag>
            <p>{{ applicationResult.match_reason }}</p>
          </div>
        </el-alert>

        <el-card class="application-card" shadow="never">
          <el-alert
            v-if="!animalsLoading && adoptableAnimals.length === 0"
            class="no-animal-alert"
            type="warning"
            :closable="false"
            show-icon
            :title="labels.noAdoptable"
          />
          <el-form
            ref="applicationFormRef"
            :model="applicationForm"
            :rules="applicationRules"
            label-position="top"
            @submit.prevent="submitApplication"
          >
            <div class="form-grid">
              <el-form-item :label="labels.animal" prop="animal_id" class="span-2">
                <el-select
                  v-model="applicationForm.animal_id"
                  filterable
                  :loading="animalsLoading"
                  class="full-width"
                >
                  <el-option
                    v-for="animal in adoptableAnimals"
                    :key="animal.id"
                    :label="animalOptionLabel(animal)"
                    :value="animal.id"
                  />
                </el-select>
              </el-form-item>
              <el-form-item :label="labels.applicantName" prop="applicant_name">
                <el-input v-model="applicationForm.applicant_name" maxlength="50" />
              </el-form-item>
              <el-form-item :label="labels.contact" prop="contact">
                <el-input v-model="applicationForm.contact" maxlength="50" />
              </el-form-item>
              <el-form-item :label="labels.housing" prop="housing_type">
                <el-select v-model="applicationForm.housing_type" class="full-width">
                  <el-option v-for="item in HOUSING_TYPE_OPTIONS" :key="item" :label="item" :value="item" />
                </el-select>
              </el-form-item>
              <el-form-item :label="labels.experience" prop="pet_experience">
                <el-select v-model="applicationForm.pet_experience" class="full-width">
                  <el-option v-for="item in PET_EXPERIENCE_OPTIONS" :key="item" :label="item" :value="item" />
                </el-select>
              </el-form-item>
              <el-form-item :label="labels.dailyHours" prop="daily_hours">
                <el-input-number v-model="applicationForm.daily_hours" :min="0" :max="24" class="full-width" />
              </el-form-item>
            </div>

            <div v-if="selectedAnimal" class="selected-animal">
              <strong>{{ selectedAnimal.name }}</strong>
              <span>{{ selectedAnimal.code }} &middot; {{ selectedAnimal.species }} / {{ selectedAnimal.breed }}</span>
              <el-tag :type="animalTagType(selectedAnimal.status)">{{ selectedAnimal.status }}</el-tag>
            </div>

            <div class="form-actions">
              <el-button
                type="primary"
                size="large"
                native-type="submit"
                :loading="submittingApplication"
                :disabled="adoptableAnimals.length === 0"
              >
                {{ labels.submit }}
              </el-button>
              <el-button size="large" plain @click="resetApplication">{{ labels.reset }}</el-button>
            </div>
          </el-form>
        </el-card>
      </el-tab-pane>

      <el-tab-pane :label="listTabLabel" name="list">
        <el-card class="list-card" shadow="never">
          <el-form :inline="true" class="filter-form" @submit.prevent="searchApplications">
            <el-form-item :label="labels.auditStatus">
              <el-select v-model="filters.audit_status" clearable>
                <el-option v-for="item in ADOPTION_AUDIT_STATUS_OPTIONS" :key="item" :label="item" :value="item" />
              </el-select>
            </el-form-item>
            <el-form-item :label="labels.followStatus">
              <el-select v-model="filters.follow_up_status" clearable>
                <el-option v-for="item in FOLLOW_UP_STATUS_OPTIONS" :key="item" :label="item" :value="item" />
              </el-select>
            </el-form-item>
            <el-form-item v-if="isAdmin" :label="labels.sort">
              <el-select v-model="selectedSortIndex">
                <el-option
                  v-for="(item, index) in ADOPTION_SORT_OPTIONS"
                  :key="`${item.sort}-${item.order}`"
                  :label="item.label"
                  :value="index"
                />
              </el-select>
            </el-form-item>
            <el-form-item>
              <el-button type="primary" native-type="submit" :loading="listLoading">{{ labels.filter }}</el-button>
              <el-button plain @click="resetFilters">{{ labels.resetFilter }}</el-button>
            </el-form-item>
          </el-form>

          <el-table v-loading="listLoading" :data="applications" row-key="id">
            <el-table-column :label="labels.animalInfo" min-width="150">
              <template #default="{ row }">
                <strong>{{ row.animal_name }}</strong>
                <p class="cell-subtitle">{{ row.animal_code }}</p>
                <el-tag :type="animalTagType(row.animal_status)" size="small">{{ row.animal_status }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column :label="labels.applicant" min-width="150">
              <template #default="{ row }">
                <strong>{{ row.applicant_name }}</strong>
                <p class="cell-subtitle">{{ row.contact }}</p>
              </template>
            </el-table-column>
            <el-table-column :label="labels.match" min-width="160">
              <template #default="{ row }">
                <strong class="score">{{ row.match_score }}</strong>
                <el-tag type="success" effect="plain" size="small">{{ row.match_level }}</el-tag>
                <el-popover placement="top" :width="300" trigger="click">
                  <template #reference>
                    <el-button link type="primary">{{ labels.matchHint }}</el-button>
                  </template>
                  <p class="match-reason">{{ row.match_reason }}</p>
                </el-popover>
              </template>
            </el-table-column>
            <el-table-column :label="labels.auditStatus" min-width="170">
              <template #default="{ row }">
                <el-tag :type="auditTagType(row.audit_status)">{{ row.audit_status }}</el-tag>
                <el-tag
                  v-if="row.audit_status === ADOPTION_AUDIT_STATUS.PENDING && row.animal_status === ANIMAL_STATUS.ADOPTED"
                  class="adopted-warning"
                  type="warning"
                  size="small"
                >
                  {{ labels.adoptedWarning }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column :label="labels.followStatus" min-width="150">
              <template #default="{ row }">
                <el-tag :type="followTagType(row.follow_up_status)">{{ row.follow_up_status }}</el-tag>
                <p class="cell-subtitle">{{ formatDateTime(row.follow_up_at) }}</p>
              </template>
            </el-table-column>
            <el-table-column v-if="isAdmin" :label="labels.actions" fixed="right" width="190">
              <template #default="{ row }">
                <template v-if="row.audit_status === ADOPTION_AUDIT_STATUS.PENDING">
                  <el-button type="primary" link @click="openAuditDialog(row, 'approve')">{{ labels.approve }}</el-button>
                  <el-button type="danger" link @click="openAuditDialog(row, 'reject')">{{ labels.reject }}</el-button>
                </template>
                <el-button
                  v-else-if="row.audit_status === ADOPTION_AUDIT_STATUS.APPROVED"
                  type="primary"
                  link
                  @click="openFollowDialog(row)"
                >
                  {{ labels.followDialogTitle }}
                </el-button>
              </template>
            </el-table-column>
          </el-table>

          <el-empty v-if="!listLoading && applications.length === 0" :description="labels.empty" />
          <div v-if="listTotal > 0" class="pagination-row">
            <el-pagination
              :current-page="listPage"
              :page-size="listPageSize"
              :total="listTotal"
              layout="total, prev, pager, next"
              background
              @current-change="handlePageChange"
            />
          </div>
        </el-card>
      </el-tab-pane>
    </el-tabs>

    <el-dialog v-model="auditDialogVisible" :title="auditDialogTitle" width="min(540px, 92vw)" destroy-on-close>
      <div v-if="auditApplication" class="dialog-summary">
        <strong>{{ auditApplication.applicant_name }}</strong>
        <span>{{ auditApplication.animal_name }} &middot; {{ auditApplication.animal_code }}</span>
        <p>{{ labels.match }}：{{ auditApplication.match_score }} / {{ auditApplication.match_level }}</p>
      </div>
      <el-form label-position="top">
        <el-form-item :label="labels.auditRemark">
          <el-input v-model="auditForm.audit_remark" type="textarea" :rows="3" maxlength="255" show-word-limit />
        </el-form-item>
        <el-form-item v-if="auditForm.action === 'approve'" :label="labels.followUpAt">
          <el-date-picker v-model="auditForm.follow_up_at" type="datetime" class="full-width" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="auditDialogVisible = false">{{ labels.close }}</el-button>
        <el-button :type="auditForm.action === 'approve' ? 'primary' : 'danger'" :loading="auditDialogLoading" @click="submitAudit">
          {{ labels.confirmAudit }}
        </el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="followDialogVisible" :title="labels.followDialogTitle" width="min(540px, 92vw)" destroy-on-close>
      <div v-if="followApplication" class="dialog-summary">
        <strong>{{ followApplication.applicant_name }}</strong>
        <span>{{ followApplication.animal_name }} &middot; {{ followApplication.animal_code }}</span>
      </div>
      <el-form label-position="top">
        <el-form-item :label="labels.followStatus">
          <el-select v-model="followForm.follow_up_status" class="full-width">
            <el-option v-for="item in FOLLOW_UP_STATUS_OPTIONS" :key="item" :label="item" :value="item" />
          </el-select>
        </el-form-item>
        <el-form-item :label="labels.followUpAt">
          <el-date-picker v-model="followForm.follow_up_at" type="datetime" class="full-width" />
        </el-form-item>
        <el-form-item :label="labels.followRemark">
          <el-input v-model="followForm.follow_up_remark" type="textarea" :rows="3" maxlength="255" show-word-limit />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="followDialogVisible = false">{{ labels.close }}</el-button>
        <el-button type="primary" :loading="followDialogLoading" @click="submitFollowUp">{{ labels.saveFollow }}</el-button>
      </template>
    </el-dialog>
  </section>
</template>

<style scoped>
.adoption-page {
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

.application-card,
.list-card {
  border: 1px solid var(--wp-border);
  border-radius: 16px;
  margin-top: 16px;
}

.result-alert {
  border-radius: 14px;
}

.match-result {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
  margin-top: 8px;
}

.match-result strong {
  font-size: 36px;
}

.match-result p {
  width: 100%;
  margin: 0;
  line-height: 1.65;
}

.no-animal-alert {
  margin-bottom: 18px;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 20px;
}

.form-grid :deep(.el-select),
.form-grid :deep(.el-input),
.form-grid :deep(.el-input-number) {
  width: 100%;
}

.span-2 {
  grid-column: 1 / -1;
}

.selected-animal {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
  margin: 4px 0 22px;
  padding: 14px 16px;
  border-left: 4px solid var(--wp-primary);
  background: var(--wp-primary-soft);
}

.selected-animal span {
  color: var(--wp-muted);
}

.form-actions {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
}

.form-actions :deep(.el-button) {
  min-width: 120px;
  min-height: 44px;
}

.filter-form {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 8px;
  margin-bottom: 8px;
}

.filter-form :deep(.el-select) {
  width: 150px;
}

.cell-subtitle {
  margin: 5px 0;
  color: var(--wp-muted);
  font-size: 12px;
}

.score {
  margin-right: 8px;
  color: var(--wp-accent);
  font-size: 20px;
}

.match-reason {
  margin: 0;
  line-height: 1.7;
}

.adopted-warning {
  display: block;
  width: fit-content;
  margin-top: 6px;
}

.pagination-row {
  display: flex;
  justify-content: flex-end;
  margin-top: 18px;
}

.dialog-summary {
  margin-bottom: 18px;
  padding: 14px 16px;
  border-left: 4px solid var(--wp-primary);
  background: var(--wp-primary-soft);
}

.dialog-summary strong,
.dialog-summary span,
.dialog-summary p {
  display: block;
}

.dialog-summary span {
  margin-top: 4px;
  color: var(--wp-muted);
  font-size: 12px;
}

.dialog-summary p {
  margin: 8px 0 0;
}

.full-width {
  width: 100%;
}

@media (max-width: 760px) {
  .form-grid {
    grid-template-columns: 1fr;
  }

  .span-2 {
    grid-column: auto;
  }

  .form-actions {
    flex-direction: column;
  }

  .form-actions :deep(.el-button) {
    width: 100%;
    margin-left: 0;
  }

  .filter-form {
    display: grid;
    grid-template-columns: 1fr;
  }

  .filter-form :deep(.el-select) {
    width: 100%;
  }

  .pagination-row {
    justify-content: flex-start;
    overflow-x: auto;
  }
}
</style>
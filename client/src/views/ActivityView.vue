<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus/es/components/message/index';

import { createActivity, getActivities } from '../api/activities';
import {
  ACTIVITY_FLOW_TAG_TYPE,
  ACTIVITY_FLOW_TYPE,
  ACTIVITY_FLOW_TYPE_OPTIONS,
  ACTIVITY_RECORD_TAG_TYPE,
  ACTIVITY_RECORD_TYPE,
  ACTIVITY_RECORD_TYPE_OPTIONS,
  ACTIVITY_USER_FLOW_TYPE_OPTIONS
} from '../constants/activities';
import { ROLES } from '../constants/roles';
import { useUserStore } from '../stores/user';
import { formatDateTime } from '../utils/date';

const userStore = useUserStore();
const canConsume = computed(() => [ROLES.VOLUNTEER, ROLES.ADMIN].includes(userStore.role));

const labels = {
  pageTitle: '\u5fd7\u613f\u4e0e\u7269\u8d44',
  pageDescription: '\u767b\u8bb0\u5fd7\u613f\u62a5\u540d\u3001\u7269\u8d44\u6350\u8d60\u4e0e\u6d88\u8017\uff0c\u5e76\u67e5\u770b\u516c\u5f00\u8bb0\u5f55\u3002',
  formTitle: '\u65b0\u589e\u5fd7\u613f\u6216\u7269\u8d44\u8bb0\u5f55',
  recordType: '\u8bb0\u5f55\u7c7b\u578b',
  flowType: '\u6d41\u8f6c\u7c7b\u578b',
  title: '\u6807\u9898',
  participant: '\u53c2\u4e0e\u4eba / \u6350\u8d60\u4eba',
  contact: '\u8054\u7cfb\u65b9\u5f0f',
  quantity: '\u6570\u91cf',
  remark: '\u5907\u6ce8',
  submit: '\u63d0\u4ea4\u8bb0\u5f55',
  reset: '\u6e05\u7a7a',
  listTitle: '\u516c\u5f00\u8bb0\u5f55',
  filter: '\u7b5b\u9009',
  resetFilter: '\u91cd\u7f6e',
  allRecordTypes: '\u5168\u90e8\u7c7b\u578b',
  allFlowTypes: '\u5168\u90e8\u6d41\u8f6c\u7c7b\u578b',
  empty: '\u6682\u65e0\u7b26\u5408\u6761\u4ef6\u7684\u8bb0\u5f55',
  titleColumn: '\u6807\u9898',
  typeColumn: '\u7c7b\u578b',
  participantColumn: '\u53c2\u4e0e\u4eba / \u6350\u8d60\u4eba',
  quantityColumn: '\u6570\u91cf',
  remarkColumn: '\u5907\u6ce8',
  timeColumn: '\u65f6\u95f4',
  consumeRestricted: '\u6d88\u8017\u8bb0\u5f55\u4ec5\u9650\u5fd7\u613f\u8005\u548c\u7ba1\u7406\u5458\u586b\u5199\u3002'
};

const formRef = ref();
const submitting = ref(false);
const form = reactive({
  record_type: ACTIVITY_RECORD_TYPE.VOLUNTEER,
  title: '',
  participant_or_donor: '',
  contact: '',
  quantity: 1,
  flow_type: ACTIVITY_FLOW_TYPE.SIGN_UP,
  remark: ''
});

const flowTypeOptions = computed(() => {
  return canConsume.value ? ACTIVITY_FLOW_TYPE_OPTIONS : ACTIVITY_USER_FLOW_TYPE_OPTIONS;
});

const rules = {
  record_type: [{ required: true, message: '\u8bf7\u9009\u62e9\u8bb0\u5f55\u7c7b\u578b', trigger: 'change' }],
  flow_type: [{ required: true, message: '\u8bf7\u9009\u62e9\u6d41\u8f6c\u7c7b\u578b', trigger: 'change' }],
  title: [{ required: true, message: '\u8bf7\u8f93\u5165\u6807\u9898', trigger: 'blur' }],
  participant_or_donor: [{ required: true, message: '\u8bf7\u8f93\u5165\u53c2\u4e0e\u4eba\u6216\u6350\u8d60\u4eba', trigger: 'blur' }]
};

const resetForm = () => {
  form.record_type = ACTIVITY_RECORD_TYPE.VOLUNTEER;
  form.title = '';
  form.participant_or_donor = '';
  form.contact = '';
  form.quantity = 1;
  form.flow_type = ACTIVITY_FLOW_TYPE.SIGN_UP;
  form.remark = '';
  formRef.value?.clearValidate();
};

const submit = async () => {
  try {
    await formRef.value.validate();
  } catch (error) {
    return;
  }

  submitting.value = true;
  try {
    await createActivity({ ...form });
    ElMessage.success('\u8bb0\u5f55\u63d0\u4ea4\u6210\u529f');
    resetForm();
    listPage.value = 1;
    await loadActivities();
  } catch (error) {
    // The request interceptor displays the business error.
  } finally {
    submitting.value = false;
  }
};

const activities = ref([]);
const total = ref(0);
const listPage = ref(1);
const pageSize = ref(10);
const loading = ref(false);
const filters = reactive({
  record_type: '',
  flow_type: ''
});

const recordTagType = (type) => ACTIVITY_RECORD_TAG_TYPE[type] || 'info';
const flowTagType = (type) => ACTIVITY_FLOW_TAG_TYPE[type] || 'info';

const loadActivities = async () => {
  loading.value = true;
  try {
    const response = await getActivities({
      record_type: filters.record_type || undefined,
      flow_type: filters.flow_type || undefined,
      page: listPage.value,
      pageSize: pageSize.value
    });
    activities.value = response.data.list;
    total.value = response.data.total;
  } catch (error) {
    activities.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
};

const searchActivities = () => {
  listPage.value = 1;
  loadActivities();
};

const resetFilters = () => {
  filters.record_type = '';
  filters.flow_type = '';
  listPage.value = 1;
  loadActivities();
};

const handlePageChange = (pageNumber) => {
  listPage.value = pageNumber;
  loadActivities();
};

onMounted(loadActivities);
</script>

<template>
  <section class="activity-page">
    <header class="page-heading">
      <div>
        <p class="page-heading__eyebrow">Volunteer &amp; Supplies</p>
        <h2>{{ labels.pageTitle }}</h2>
        <p>{{ labels.pageDescription }}</p>
      </div>
    </header>

    <div class="activity-layout">
      <el-card class="form-card" shadow="never">
        <template #header>
          <h3>{{ labels.formTitle }}</h3>
        </template>
        <el-alert
          v-if="!canConsume"
          class="role-alert"
          type="info"
          :closable="false"
          show-icon
          :title="labels.consumeRestricted"
        />
        <el-form ref="formRef" :model="form" :rules="rules" label-position="top" @submit.prevent="submit">
          <div class="record-type-row">
            <el-form-item :label="labels.recordType" prop="record_type">
              <el-select v-model="form.record_type" class="full-width">
                <el-option v-for="item in ACTIVITY_RECORD_TYPE_OPTIONS" :key="item" :label="item" :value="item" />
              </el-select>
            </el-form-item>
            <el-form-item :label="labels.flowType" prop="flow_type">
              <el-select v-model="form.flow_type" class="full-width">
                <el-option v-for="item in flowTypeOptions" :key="item" :label="item" :value="item" />
              </el-select>
            </el-form-item>
          </div>
          <el-form-item :label="labels.title" prop="title">
            <el-input v-model="form.title" maxlength="100" show-word-limit />
          </el-form-item>
          <el-form-item :label="labels.participant" prop="participant_or_donor">
            <el-input v-model="form.participant_or_donor" maxlength="60" />
          </el-form-item>
          <div class="record-type-row">
            <el-form-item :label="labels.contact" prop="contact">
              <el-input v-model="form.contact" maxlength="50" />
            </el-form-item>
            <el-form-item :label="labels.quantity" prop="quantity">
              <el-input-number v-model="form.quantity" :min="1" :max="2147483647" controls-position="right" class="full-width" />
            </el-form-item>
          </div>
          <el-form-item :label="labels.remark" prop="remark">
            <el-input v-model="form.remark" type="textarea" :rows="4" maxlength="255" show-word-limit />
          </el-form-item>
          <div class="form-actions">
            <el-button type="primary" size="large" native-type="submit" :loading="submitting">{{ labels.submit }}</el-button>
            <el-button size="large" plain @click="resetForm">{{ labels.reset }}</el-button>
          </div>
        </el-form>
      </el-card>

      <el-card class="list-card" shadow="never">
        <template #header>
          <div class="list-heading">
            <h3>{{ labels.listTitle }}</h3>
            <span>{{ total }} {{ '\u6761\u8bb0\u5f55' }}</span>
          </div>
        </template>

        <el-form :inline="true" class="filter-form" @submit.prevent="searchActivities">
          <el-form-item :label="labels.typeColumn">
            <el-select v-model="filters.record_type" :placeholder="labels.allRecordTypes" clearable>
              <el-option v-for="item in ACTIVITY_RECORD_TYPE_OPTIONS" :key="item" :label="item" :value="item" />
            </el-select>
          </el-form-item>
          <el-form-item :label="labels.flowType">
            <el-select v-model="filters.flow_type" :placeholder="labels.allFlowTypes" clearable>
              <el-option v-for="item in ACTIVITY_FLOW_TYPE_OPTIONS" :key="item" :label="item" :value="item" />
            </el-select>
          </el-form-item>
          <el-form-item>
            <el-button type="primary" native-type="submit" :loading="loading">{{ labels.filter }}</el-button>
            <el-button plain @click="resetFilters">{{ labels.resetFilter }}</el-button>
          </el-form-item>
        </el-form>

        <el-table v-loading="loading" :data="activities" row-key="id">
          <el-table-column :label="labels.titleColumn" min-width="180">
            <template #default="{ row }">
              <strong>{{ row.title }}</strong>
              <p class="cell-subtitle">{{ row.participant_or_donor }}</p>
            </template>
          </el-table-column>
          <el-table-column :label="labels.typeColumn" width="100">
            <template #default="{ row }">
              <el-tag :type="recordTagType(row.record_type)">{{ row.record_type }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column :label="labels.flowType" width="100">
            <template #default="{ row }">
              <el-tag :type="flowTagType(row.flow_type)" effect="plain">{{ row.flow_type }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column :label="labels.quantityColumn" width="90">
            <template #default="{ row }">{{ row.quantity }}</template>
          </el-table-column>
          <el-table-column :label="labels.remarkColumn" min-width="160" show-overflow-tooltip>
            <template #default="{ row }">{{ row.remark || '-' }}</template>
          </el-table-column>
          <el-table-column :label="labels.timeColumn" min-width="170">
            <template #default="{ row }">{{ formatDateTime(row.created_at) }}</template>
          </el-table-column>
        </el-table>

        <el-empty v-if="!loading && activities.length === 0" :description="labels.empty" />
        <div v-if="total > 0" class="pagination-row">
          <el-pagination
            :current-page="listPage"
            :page-size="pageSize"
            :total="total"
            layout="total, prev, pager, next"
            background
            @current-change="handlePageChange"
          />
        </div>
      </el-card>
    </div>
  </section>
</template>

<style scoped>
.activity-page {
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

.activity-layout {
  display: grid;
  grid-template-columns: minmax(320px, 0.75fr) minmax(0, 1.25fr);
  gap: 18px;
  align-items: start;
}

.form-card,
.list-card {
  border: 1px solid var(--wp-border);
  border-radius: 16px;
}

.form-card :deep(.el-card__header),
.list-card :deep(.el-card__header) {
  border-bottom-color: var(--wp-border);
}

.form-card h3,
.list-card h3 {
  margin: 0;
  color: var(--wp-text);
  font-size: 18px;
}

.role-alert {
  margin-bottom: 16px;
}

.record-type-row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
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

.list-heading {
  display: flex;
  gap: 12px;
  align-items: center;
  justify-content: space-between;
}

.list-heading span {
  color: var(--wp-muted);
  font-size: 12px;
}

.filter-form {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 8px;
  margin-bottom: 8px;
}

.filter-form :deep(.el-select) {
  width: 140px;
}

.cell-subtitle {
  margin: 5px 0 0;
  color: var(--wp-muted);
  font-size: 12px;
}

.pagination-row {
  display: flex;
  justify-content: flex-end;
  margin-top: 18px;
}

@media (max-width: 1050px) {
  .activity-layout {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 620px) {
  .record-type-row {
    grid-template-columns: 1fr;
    gap: 0;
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
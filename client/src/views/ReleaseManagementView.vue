<script setup>
import { onMounted, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus/es/components/message/index';
import { ElMessageBox } from 'element-plus/es/components/message-box/index';

import { getAnimals, releaseAnimal } from '../api/animals';
import {
  ANIMAL_SPECIES_OPTIONS,
  ANIMAL_STATUS,
  ANIMAL_STATUS_TAG_TYPE
} from '../constants/animals';
import { formatDateTime } from '../utils/date';

const labels = {
  pageTitle: '\u653e\u5f52\u7ba1\u7406',
  pageDescription: '\u4ec5\u5bf9\u5f53\u524d\u4e3a\u300c\u53ef\u9886\u517b\u300d\u7684\u52a8\u7269\u6267\u884c\u653e\u5f52\uff0c\u64cd\u4f5c\u524d\u9700\u4e8c\u6b21\u786e\u8ba4\u3002',
  total: '\u53ef\u653e\u5f52\u52a8\u7269',
  species: '\u7269\u79cd',
  allSpecies: '\u5168\u90e8\u7269\u79cd',
  keyword: '\u5173\u952e\u8bcd',
  keywordPlaceholder: '\u540d\u79f0\u3001\u7f16\u53f7\u6216\u53d1\u73b0\u5730\u70b9',
  search: '\u67e5\u8be2',
  reset: '\u91cd\u7f6e',
  code: '\u7f16\u53f7',
  animal: '\u52a8\u7269',
  gender: '\u6027\u522b',
  care: '\u7167\u62a4\u96be\u5ea6',
  location: '\u53d1\u73b0\u5730\u70b9',
  status: '\u72b6\u6001',
  createdAt: '\u5165\u6863\u65f6\u95f4',
  action: '\u64cd\u4f5c',
  release: '\u653e\u5f52',
  empty: '\u6682\u65e0\u53ef\u653e\u5f52\u52a8\u7269'
};

const animals = ref([]);
const total = ref(0);
const loading = ref(false);
const releasingId = ref(null);
const page = ref(1);
const pageSize = ref(10);
const filters = reactive({
  species: '',
  keyword: ''
});

const statusTagType = (status) => ANIMAL_STATUS_TAG_TYPE[status] || 'info';

const loadAnimals = async () => {
  loading.value = true;
  try {
    const response = await getAnimals({
      status: ANIMAL_STATUS.ADOPTABLE,
      species: filters.species || undefined,
      keyword: filters.keyword.trim() || undefined,
      page: page.value,
      pageSize: pageSize.value
    });
    animals.value = response.data.list;
    total.value = response.data.total;
  } catch (error) {
    animals.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
};

const search = () => {
  page.value = 1;
  loadAnimals();
};

const reset = () => {
  filters.species = '';
  filters.keyword = '';
  page.value = 1;
  loadAnimals();
};

const handlePageChange = (pageNumber) => {
  page.value = pageNumber;
  loadAnimals();
};

const handleRelease = async (animal) => {
  try {
    await ElMessageBox.confirm(
      `\u786e\u8ba4\u5c06\u300c${animal.name}\u300d\u6807\u8bb0\u4e3a\u5df2\u653e\u5f52\u5417\uff1f\u8be5\u64cd\u4f5c\u4e0d\u53ef\u64a4\u9500\u3002`,
      '\u653e\u5f52\u4e8c\u6b21\u786e\u8ba4',
      { confirmButtonText: '\u786e\u8ba4\u653e\u5f52', cancelButtonText: '\u53d6\u6d88', type: 'warning' }
    );
  } catch (error) {
    return;
  }

  releasingId.value = animal.id;
  try {
    await releaseAnimal(animal.id);
    ElMessage.success(`\u300c${animal.name}\u300d\u5df2\u653e\u5f52`);
    await loadAnimals();
  } catch (error) {
    // The request interceptor displays the business error.
  } finally {
    releasingId.value = null;
  }
};

onMounted(loadAnimals);
</script>

<template>
  <section class="release-page">
    <header class="page-heading">
      <div>
        <p class="page-heading__eyebrow">Release Management</p>
        <h2>{{ labels.pageTitle }}</h2>
        <p>{{ labels.pageDescription }}</p>
      </div>
    </header>

    <div class="summary-card">
      <span>{{ labels.total }}</span>
      <strong>{{ total }}</strong>
    </div>

    <el-card class="list-card" shadow="never">
      <el-form :inline="true" class="filter-form" @submit.prevent="search">
        <el-form-item :label="labels.species">
          <el-select v-model="filters.species" :placeholder="labels.allSpecies" clearable>
            <el-option v-for="item in ANIMAL_SPECIES_OPTIONS" :key="item" :label="item" :value="item" />
          </el-select>
        </el-form-item>
        <el-form-item :label="labels.keyword">
          <el-input v-model="filters.keyword" :placeholder="labels.keywordPlaceholder" clearable @keyup.enter="search" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" native-type="submit" :loading="loading">{{ labels.search }}</el-button>
          <el-button plain @click="reset">{{ labels.reset }}</el-button>
        </el-form-item>
      </el-form>

      <el-table v-loading="loading" :data="animals" row-key="id">
        <el-table-column :label="labels.code" prop="code" min-width="130" />
        <el-table-column :label="labels.animal" min-width="150">
          <template #default="{ row }">
            <strong>{{ row.name }}</strong>
            <p class="cell-subtitle">{{ row.species }} / {{ row.breed }}</p>
          </template>
        </el-table-column>
        <el-table-column :label="labels.gender" prop="gender" width="90" />
        <el-table-column :label="labels.care" prop="care_level" width="110" />
        <el-table-column :label="labels.location" prop="found_location" min-width="160" show-overflow-tooltip />
        <el-table-column :label="labels.status" width="100">
          <template #default="{ row }">
            <el-tag :type="statusTagType(row.status)">{{ row.status }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column :label="labels.createdAt" min-width="170">
          <template #default="{ row }">{{ formatDateTime(row.created_at) }}</template>
        </el-table-column>
        <el-table-column :label="labels.action" fixed="right" width="110">
          <template #default="{ row }">
            <el-button
              type="warning"
              plain
              :loading="releasingId === row.id"
              @click="handleRelease(row)"
            >
              {{ labels.release }}
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <el-empty v-if="!loading && animals.length === 0" :description="labels.empty" />
      <div v-if="total > 0" class="pagination-row">
        <el-pagination
          :current-page="page"
          :page-size="pageSize"
          :total="total"
          layout="total, prev, pager, next"
          background
          @current-change="handlePageChange"
        />
      </div>
    </el-card>
  </section>
</template>

<style scoped>
.release-page {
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

.summary-card {
  width: min(260px, 100%);
  padding: 18px 20px;
  border: 1px solid var(--wp-border);
  border-radius: 14px;
  background: var(--wp-surface);
}

.summary-card span,
.summary-card strong {
  display: block;
}

.summary-card span {
  color: var(--wp-muted);
  font-size: 13px;
}

.summary-card strong {
  margin-top: 8px;
  color: var(--wp-text);
  font-size: 30px;
}

.list-card {
  border: 1px solid var(--wp-border);
  border-radius: 16px;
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

.filter-form :deep(.el-input) {
  width: 280px;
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

@media (max-width: 640px) {
  .filter-form {
    display: grid;
    grid-template-columns: 1fr;
  }

  .filter-form :deep(.el-select),
  .filter-form :deep(.el-input) {
    width: 100%;
  }

  .pagination-row {
    justify-content: flex-start;
    overflow-x: auto;
  }
}
</style>
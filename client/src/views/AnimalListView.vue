<script setup>
import { computed, onMounted, reactive, ref } from 'vue';

import { getAnimalDetail, getAnimals } from '../api/animals';
import {
  ANIMAL_SPECIES_OPTIONS,
  ANIMAL_STATUS,
  ANIMAL_STATUS_OPTIONS,
  ANIMAL_STATUS_TAG_TYPE
} from '../constants/animals';
import { formatDateTime } from '../utils/date';

const pageTitle = '\u52a8\u7269\u6863\u6848';
const pageDescription = '\u6309\u72b6\u6001\u3001\u7269\u79cd\u548c\u5173\u952e\u8bcd\u67e5\u8be2\uff0c\u6253\u5f00\u8be6\u60c5\u67e5\u770b\u6551\u52a9\u65f6\u95f4\u7ebf\u3002';
const labels = {
  status: '\u72b6\u6001',
  species: '\u7269\u79cd',
  keyword: '\u5173\u952e\u8bcd',
  search: '\u67e5\u8be2',
  reset: '\u91cd\u7f6e',
  allStatus: '\u5168\u90e8\u72b6\u6001',
  allSpecies: '\u5168\u90e8\u7269\u79cd',
  keywordPlaceholder: '\u52a8\u7269\u540d\u79f0\u3001\u7f16\u53f7\u6216\u53d1\u73b0\u5730\u70b9',
  empty: '\u6682\u65e0\u7b26\u5408\u6761\u4ef6\u7684\u52a8\u7269\u6863\u6848',
  viewDetail: '\u67e5\u770b\u8be6\u60c5',
  detail: '\u6863\u6848\u8be6\u60c5',
  overview: '\u57fa\u672c\u4fe1\u606f',
  description: '\u6863\u6848\u63cf\u8ff0',
  timeline: '\u6551\u52a9\u65f6\u95f4\u7ebf',
  rejectReason: '\u9a73\u56de\u539f\u56e0',
  noTimeline: '\u6682\u65e0\u6551\u52a9\u8bb0\u5f55',
  noDescription: '\u6682\u65e0\u6863\u6848\u63cf\u8ff0'
};

const filters = reactive({
  status: '',
  species: '',
  keyword: ''
});
const animals = ref([]);
const total = ref(0);
const page = ref(1);
const pageSize = ref(12);
const loading = ref(false);
const drawerVisible = ref(false);
const detailLoading = ref(false);
const detail = ref(null);
const imageErrors = ref(new Set());

const drawerTitle = computed(() => {
  return detail.value ? `${detail.value.name} \u00b7 ${detail.value.code}` : labels.detail;
});

const statusTagType = (status) => ANIMAL_STATUS_TAG_TYPE[status] || 'info';

const loadAnimals = async () => {
  loading.value = true;
  try {
    const response = await getAnimals({
      status: filters.status || undefined,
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

const handleSearch = () => {
  page.value = 1;
  loadAnimals();
};

const handleReset = () => {
  filters.status = '';
  filters.species = '';
  filters.keyword = '';
  page.value = 1;
  loadAnimals();
};

const handlePageChange = (nextPage) => {
  page.value = nextPage;
  loadAnimals();
};

const openDetail = async (animal) => {
  drawerVisible.value = true;
  detail.value = null;
  detailLoading.value = true;

  try {
    const response = await getAnimalDetail(animal.id);
    detail.value = response.data;
  } catch (error) {
    drawerVisible.value = false;
  } finally {
    detailLoading.value = false;
  }
};

const markImageError = (animalId) => {
  const next = new Set(imageErrors.value);
  next.add(animalId);
  imageErrors.value = next;
};

const hasImage = (animal) => Boolean(animal.image_url) && !imageErrors.value.has(animal.id);
const initial = (animal) => animal.name?.slice(0, 1) || 'P';
const formatCost = (cost) => `\u00a5${Number(cost || 0).toFixed(2)}`;

onMounted(loadAnimals);
</script>

<template>
  <section class="animal-page">
    <header class="page-heading">
      <div>
        <p class="page-heading__eyebrow">Animal Records</p>
        <h2>{{ pageTitle }}</h2>
        <p>{{ pageDescription }}</p>
      </div>
      <el-button type="primary" size="large" :loading="loading" @click="loadAnimals">
        {{ '\u5237\u65b0\u6863\u6848' }}
      </el-button>
    </header>

    <el-card class="filter-card" shadow="never">
      <el-form :inline="true" class="filter-form" @submit.prevent="handleSearch">
        <el-form-item :label="labels.status">
          <el-select v-model="filters.status" :placeholder="labels.allStatus" clearable>
            <el-option v-for="item in ANIMAL_STATUS_OPTIONS" :key="item" :label="item" :value="item" />
          </el-select>
        </el-form-item>
        <el-form-item :label="labels.species">
          <el-select v-model="filters.species" :placeholder="labels.allSpecies" clearable>
            <el-option v-for="item in ANIMAL_SPECIES_OPTIONS" :key="item" :label="item" :value="item" />
          </el-select>
        </el-form-item>
        <el-form-item :label="labels.keyword">
          <el-input
            v-model="filters.keyword"
            :placeholder="labels.keywordPlaceholder"
            clearable
            @keyup.enter="handleSearch"
          />
        </el-form-item>
        <el-form-item class="filter-actions">
          <el-button type="primary" native-type="submit" :loading="loading">{{ labels.search }}</el-button>
          <el-button plain @click="handleReset">{{ labels.reset }}</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <div v-loading="loading" class="animal-results">
      <div v-if="animals.length > 0" class="animal-grid">
        <article v-for="animal in animals" :key="animal.id" class="animal-card">
          <div class="animal-card__media">
            <img
              v-if="hasImage(animal)"
              :src="animal.image_url"
              :alt="`${animal.name}\u7684\u7167\u7247`"
              @error="markImageError(animal.id)"
            />
            <span v-else class="animal-card__placeholder">{{ initial(animal) }}</span>
            <el-tag class="animal-card__status" :type="statusTagType(animal.status)" effect="dark">
              {{ animal.status }}
            </el-tag>
          </div>
          <div class="animal-card__body">
            <div class="animal-card__title">
              <div>
                <h3>{{ animal.name }}</h3>
                <p>{{ animal.code }}</p>
              </div>
              <span class="animal-card__care">{{ animal.care_level }}</span>
            </div>
            <dl class="animal-card__meta">
              <div><dt>{{ '\u7269\u79cd' }}</dt><dd>{{ animal.species }} / {{ animal.breed }}</dd></div>
              <div><dt>{{ '\u53d1\u73b0\u5730\u70b9' }}</dt><dd>{{ animal.found_location }}</dd></div>
              <div><dt>{{ '\u5165\u6863\u65f6\u95f4' }}</dt><dd>{{ formatDateTime(animal.created_at) }}</dd></div>
            </dl>
            <el-button class="animal-card__button" plain @click="openDetail(animal)">
              {{ labels.viewDetail }}
            </el-button>
          </div>
        </article>
      </div>

      <el-empty v-else-if="!loading" :description="labels.empty" />
    </div>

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

    <el-drawer
      v-model="drawerVisible"
      :title="drawerTitle"
      size="min(620px, 92vw)"
      destroy-on-close
    >
      <div v-loading="detailLoading" class="detail-body">
        <template v-if="detail">
          <div class="detail-heading">
            <div>
              <p>{{ detail.code }}</p>
              <h3>{{ detail.name }}</h3>
            </div>
            <el-tag :type="statusTagType(detail.status)" effect="dark">{{ detail.status }}</el-tag>
          </div>

          <el-alert
            v-if="detail.status === ANIMAL_STATUS.REJECTED"
            class="reject-alert"
            type="error"
            :closable="false"
            show-icon
            :title="'\u8be5\u6863\u6848\u5df2\u9a73\u56de\uff0c\u5982\u9700\u91cd\u65b0\u4e0a\u62a5\u8bf7\u65b0\u5efa\u6863\u6848'"
          >
            <p class="reject-alert__reason">{{ labels.rejectReason }}：{{ detail.reject_reason || '-' }}</p>
          </el-alert>

          <section class="detail-section">
            <h4>{{ labels.overview }}</h4>
            <el-descriptions :column="1" border>
              <el-descriptions-item :label="'\u7f16\u53f7'">{{ detail.code }}</el-descriptions-item>
              <el-descriptions-item :label="'\u7269\u79cd'">{{ detail.species }} / {{ detail.breed }}</el-descriptions-item>
              <el-descriptions-item :label="'\u6027\u522b / \u5e74\u9f84'">{{ detail.gender }} / {{ detail.age_stage }}</el-descriptions-item>
              <el-descriptions-item :label="'\u6bdb\u8272'">{{ detail.color || '-' }}</el-descriptions-item>
              <el-descriptions-item :label="'\u5065\u5eb7\u72b6\u6001'">{{ detail.health_status }}</el-descriptions-item>
              <el-descriptions-item :label="'\u7167\u62a4\u96be\u5ea6'">{{ detail.care_level }}</el-descriptions-item>
              <el-descriptions-item :label="'\u53d1\u73b0\u5730\u70b9'">{{ detail.found_location }}</el-descriptions-item>
              <el-descriptions-item :label="'\u5165\u6863\u65f6\u95f4'">{{ formatDateTime(detail.created_at) }}</el-descriptions-item>
            </el-descriptions>
          </section>

          <section class="detail-section">
            <h4>{{ labels.description }}</h4>
            <p class="detail-text">{{ detail.description || labels.noDescription }}</p>
          </section>

          <section class="detail-section">
            <h4>{{ labels.timeline }}</h4>
            <el-timeline v-if="detail.rescues?.length">
              <el-timeline-item
                v-for="rescue in detail.rescues"
                :key="rescue.id"
                :timestamp="formatDateTime(rescue.created_at)"
                placement="top"
              >
                <div class="timeline-card">
                  <div class="timeline-card__head">
                    <strong>{{ rescue.stage }}</strong>
                    <span>{{ formatCost(rescue.cost) }}</span>
                  </div>
                  <p>{{ rescue.content }}</p>
                  <small>{{ rescue.handler_name }}</small>
                </div>
              </el-timeline-item>
            </el-timeline>
            <el-empty v-else :description="labels.noTimeline" :image-size="64" />
          </section>
        </template>
      </div>
    </el-drawer>
  </section>
</template>

<style scoped>
.animal-page {
  display: grid;
  gap: 20px;
}

.page-heading {
  display: flex;
  gap: 24px;
  align-items: flex-end;
  justify-content: space-between;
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

.filter-card {
  border: 1px solid var(--wp-border);
  border-radius: 16px;
}

.filter-form {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 8px;
}

.filter-form :deep(.el-form-item) {
  margin-right: 8px;
  margin-bottom: 8px;
}

.filter-form :deep(.el-select) {
  width: 150px;
}

.filter-form :deep(.el-input) {
  width: 260px;
}

.filter-actions {
  margin-left: auto;
}

.animal-results {
  min-height: 220px;
}

.animal-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 18px;
}

.animal-card {
  overflow: hidden;
  border: 1px solid var(--wp-border);
  border-radius: 18px;
  background: var(--wp-surface);
  transition: border-color 180ms ease;
}

.animal-card:hover {
  border-color: var(--wp-primary);
}

.animal-card__media {
  position: relative;
  display: grid;
  height: 190px;
  overflow: hidden;
  place-items: center;
  background: #d9f3ed;
}

.animal-card__media img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.animal-card__placeholder {
  display: grid;
  width: 88px;
  height: 88px;
  border: 2px solid rgba(15, 118, 110, 0.24);
  border-radius: 50%;
  place-items: center;
  color: var(--wp-primary-strong);
  font-size: 34px;
  font-weight: 800;
}

.animal-card__status {
  position: absolute;
  top: 14px;
  right: 14px;
}

.animal-card__body {
  padding: 18px;
}

.animal-card__title {
  display: flex;
  gap: 12px;
  align-items: flex-start;
  justify-content: space-between;
}

.animal-card__title h3,
.animal-card__title p {
  margin: 0;
}

.animal-card__title h3 {
  color: var(--wp-text);
  font-size: 20px;
}

.animal-card__title p {
  margin-top: 4px;
  color: var(--wp-muted);
  font-size: 12px;
}

.animal-card__care {
  padding: 5px 9px;
  border-radius: 999px;
  background: #fff7e6;
  color: #92400e;
  font-size: 12px;
  font-weight: 700;
}

.animal-card__meta {
  display: grid;
  gap: 10px;
  margin: 18px 0;
}

.animal-card__meta div {
  display: grid;
  grid-template-columns: 72px minmax(0, 1fr);
  gap: 8px;
}

.animal-card__meta dt {
  color: var(--wp-muted);
  font-size: 13px;
}

.animal-card__meta dd {
  margin: 0;
  overflow: hidden;
  color: var(--wp-text);
  font-size: 13px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.animal-card__button {
  width: 100%;
  min-height: 44px;
}

.pagination-row {
  display: flex;
  justify-content: flex-end;
  overflow-x: auto;
  padding-top: 4px;
}

.detail-body {
  min-height: 260px;
}

.detail-heading {
  display: flex;
  gap: 18px;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 18px;
  border-bottom: 1px solid var(--wp-border);
}

.detail-heading p,
.detail-heading h3 {
  margin: 0;
}

.detail-heading p {
  color: var(--wp-muted);
  font-size: 12px;
}

.detail-heading h3 {
  margin-top: 4px;
  color: var(--wp-text);
  font-size: 28px;
}

.reject-alert {
  margin-top: 18px;
}

.reject-alert__reason {
  margin: 8px 0 0;
  line-height: 1.6;
}

.detail-section {
  margin-top: 24px;
}

.detail-section h4 {
  margin: 0 0 14px;
  color: var(--wp-text);
  font-size: 17px;
}

.detail-text {
  margin: 0;
  color: var(--wp-muted);
  line-height: 1.8;
  white-space: pre-wrap;
}

.timeline-card {
  padding: 14px 16px;
  border: 1px solid var(--wp-border);
  border-radius: 12px;
  background: var(--wp-surface);
}

.timeline-card__head {
  display: flex;
  gap: 12px;
  align-items: center;
  justify-content: space-between;
}

.timeline-card__head strong {
  color: var(--wp-text);
}

.timeline-card__head span {
  color: var(--wp-accent);
  font-weight: 700;
}

.timeline-card p {
  margin: 10px 0;
  color: var(--wp-muted);
  line-height: 1.65;
}

.timeline-card small {
  color: #64748b;
}

@media (max-width: 1180px) {
  .animal-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 720px) {
  .page-heading {
    align-items: flex-start;
    flex-direction: column;
  }

  .filter-form {
    display: grid;
    grid-template-columns: 1fr;
  }

  .filter-form :deep(.el-form-item),
  .filter-form :deep(.el-select),
  .filter-form :deep(.el-input) {
    width: 100%;
    margin-right: 0;
  }

  .filter-actions {
    display: flex;
    margin-left: 0;
  }

  .animal-grid {
    grid-template-columns: 1fr;
  }

  .pagination-row {
    justify-content: flex-start;
  }
}
</style>
<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus/es/components/message/index';
import { useRoute, useRouter } from 'vue-router';

import { getAnimalDetail, getAnimals } from '../api/animals';
import { createRescue, getRescues } from '../api/rescues';
import { ANIMAL_STATUS_TAG_TYPE } from '../constants/animals';
import { RESCUE_STAGE, RESCUE_STAGE_OPTIONS, getAvailableRescueStages } from '../constants/rescues';
import { ROLES } from '../constants/roles';
import { useUserStore } from '../stores/user';
import { formatDateTime } from '../utils/date';

const route = useRoute();
const router = useRouter();
const userStore = useUserStore();
const isRecorder = computed(() => [ROLES.VOLUNTEER, ROLES.ADMIN].includes(userStore.role));

const labels = {
  pageTitle: '\u6551\u52a9\u8ffd\u8e2a',
  pageDescription: '\u67e5\u770b\u52a8\u7269\u6551\u52a9\u65f6\u95f4\u7ebf\uff0c\u5e76\u7531\u5fd7\u613f\u8005\u6216\u7ba1\u7406\u5458\u767b\u8bb0\u65b0\u7684\u6551\u52a9\u9636\u6bb5\u3002',
  chooseAnimal: '\u9009\u62e9\u52a8\u7269\u6863\u6848',
  choosePlaceholder: '\u8f93\u5165\u540d\u79f0\u6216\u7f16\u53f7\u67e5\u627e',
  refresh: '\u5237\u65b0',
  noSelection: '\u8bf7\u9009\u62e9\u4e00\u4e2a\u52a8\u7269\u6863\u6848',
  timeline: '\u6551\u52a9\u65f6\u95f4\u7ebf',
  addRecord: '\u65b0\u589e\u6551\u52a9\u8bb0\u5f55',
  permissionTitle: '\u5f55\u5165\u6743\u9650',
  stage: '\u6551\u52a9\u9636\u6bb5',
  content: '\u8bb0\u5f55\u5185\u5bb9',
  cost: '\u8d39\u7528',
  handler: '\u5904\u7406\u4eba',
  submit: '\u63d0\u4ea4\u8bb0\u5f55',
  emptyTimeline: '\u6682\u65e0\u6551\u52a9\u8bb0\u5f55',
  readOnly: '\u5f53\u524d\u8d26\u53f7\u4ec5\u53ef\u67e5\u770b\u6551\u52a9\u65f6\u95f4\u7ebf\uff0c\u65b0\u589e\u8bb0\u5f55\u4ec5\u9650\u5fd7\u613f\u8005\u548c\u7ba1\u7406\u5458\u3002',
  noStage: '\u5f53\u524d\u52a8\u7269\u72b6\u6001\u4e0d\u5141\u8bb8\u767b\u8bb0\u4efb\u4f55\u6551\u52a9\u9636\u6bb5\u3002',
  recordCount: '\u6551\u52a9\u8bb0\u5f55',
  latestStage: '\u6700\u65b0\u9636\u6bb5',
  careLevel: '\u7167\u62a4\u96be\u5ea6'
};

const animals = ref([]);
const animalsLoading = ref(false);
const selectedId = ref(null);
const selectedAnimal = ref(null);
const rescues = ref([]);
const detailLoading = ref(false);
const submitting = ref(false);
const formRef = ref();
const recordForm = reactive({
  stage: '',
  content: '',
  cost: 0,
  handler_name: '\u5fd7\u613f\u8005'
});

const rules = {
  stage: [{ required: true, message: '\u8bf7\u9009\u62e9\u6551\u52a9\u9636\u6bb5', trigger: 'change' }],
  content: [{ required: true, message: '\u8bf7\u8f93\u5165\u8bb0\u5f55\u5185\u5bb9', trigger: 'blur' }]
};

const availableStages = computed(() => {
  return getAvailableRescueStages(selectedAnimal.value?.status);
});

const canRecord = computed(() => isRecorder.value && availableStages.value.length > 0);
const latestRescue = computed(() => rescues.value.at(-1) || null);
const statusTagType = (status) => ANIMAL_STATUS_TAG_TYPE[status] || 'info';
const formatCost = (cost) => `\u00a5${Number(cost || 0).toFixed(2)}`;
const animalOptionLabel = (animal) => `${animal.name} \u00b7 ${animal.code} \u00b7 ${animal.status}`;

const refreshAnimalOptions = async () => {
  const response = await getAnimals({ page: 1, pageSize: 50 });
  animals.value = response.data.list;
};

const loadSelectedAnimal = async () => {
  if (!selectedId.value) return;
  detailLoading.value = true;

  try {
    const [animalResponse, rescueResponse] = await Promise.all([
      getAnimalDetail(selectedId.value),
      getRescues(selectedId.value)
    ]);
    selectedAnimal.value = animalResponse.data;
    rescues.value = rescueResponse.data;

    if (!availableStages.value.includes(recordForm.stage)) {
      recordForm.stage = availableStages.value[0] || '';
    }
  } catch (error) {
    selectedAnimal.value = null;
    rescues.value = [];
  } finally {
    detailLoading.value = false;
  }
};

const selectAnimal = async (animalId, updateRoute = true) => {
  selectedId.value = animalId;
  selectedAnimal.value = null;
  rescues.value = [];
  recordForm.stage = '';
  recordForm.content = '';
  recordForm.cost = 0;
  recordForm.handler_name = '\u5fd7\u613f\u8005';

  if (updateRoute) {
    await router.replace({ query: { animalId: String(animalId) } });
  }

  await loadSelectedAnimal();
};

const handleAnimalChange = async (animalId) => {
  await selectAnimal(animalId);
};

const initialize = async () => {
  animalsLoading.value = true;
  try {
    await refreshAnimalOptions();
    const requestedId = Number(route.query.animalId);
    const initialAnimal = animals.value.find((item) => Number(item.id) === requestedId) || animals.value[0];
    if (initialAnimal) {
      await selectAnimal(initialAnimal.id, false);
    }
  } catch (error) {
    animals.value = [];
  } finally {
    animalsLoading.value = false;
  }
};

const submitRecord = async () => {
  try {
    await formRef.value.validate();
  } catch (error) {
    return;
  }

  submitting.value = true;
  try {
    const response = await createRescue({
      animal_id: selectedId.value,
      stage: recordForm.stage,
      content: recordForm.content,
      cost: recordForm.cost,
      handler_name: recordForm.handler_name || '\u5fd7\u613f\u8005'
    });
    ElMessage.success(`\u6551\u52a9\u8bb0\u5f55\u5df2\u63d0\u4ea4\uff0c\u52a8\u7269\u72b6\u6001\uff1a${response.data.animal_status}`);
    recordForm.content = '';
    recordForm.cost = 0;
    recordForm.handler_name = '\u5fd7\u613f\u8005';
    formRef.value?.clearValidate();
    await Promise.all([loadSelectedAnimal(), refreshAnimalOptions()]);
  } catch (error) {
    // The request interceptor displays the business error.
  } finally {
    submitting.value = false;
  }
};

onMounted(initialize);
</script>

<template>
  <section class="rescue-page">
    <header class="page-heading">
      <div>
        <p class="page-heading__eyebrow">Rescue Timeline</p>
        <h2>{{ labels.pageTitle }}</h2>
        <p>{{ labels.pageDescription }}</p>
      </div>
    </header>

    <el-card class="selector-card" shadow="never">
      <div class="selector-row">
        <div class="selector-field">
          <label for="rescue-animal-select">{{ labels.chooseAnimal }}</label>
          <el-select
            id="rescue-animal-select"
            v-model="selectedId"
            filterable
            :loading="animalsLoading"
            :placeholder="labels.choosePlaceholder"
            @change="handleAnimalChange"
          >
            <el-option
              v-for="animal in animals"
              :key="animal.id"
              :label="animalOptionLabel(animal)"
              :value="animal.id"
            />
          </el-select>
        </div>
        <el-button size="large" plain :loading="detailLoading" @click="loadSelectedAnimal">
          {{ labels.refresh }}
        </el-button>
      </div>
    </el-card>

    <div v-if="selectedAnimal" v-loading="detailLoading" class="rescue-workspace">
      <article class="animal-summary">
        <div>
          <p>{{ selectedAnimal.code }}</p>
          <h3>{{ selectedAnimal.name }}</h3>
          <span>{{ selectedAnimal.species }} / {{ selectedAnimal.breed }} &middot; {{ selectedAnimal.found_location }}</span>
        </div>
        <el-tag :type="statusTagType(selectedAnimal.status)" effect="dark" size="large">
          {{ selectedAnimal.status }}
        </el-tag>
      </article>

      <div class="summary-grid">
        <div class="summary-item">
          <span>{{ labels.recordCount }}</span>
          <strong>{{ rescues.length }}</strong>
        </div>
        <div class="summary-item">
          <span>{{ labels.latestStage }}</span>
          <strong>{{ latestRescue?.stage || '-' }}</strong>
        </div>
        <div class="summary-item">
          <span>{{ labels.careLevel }}</span>
          <strong>{{ selectedAnimal.care_level }}</strong>
        </div>
      </div>

      <div class="workspace-grid">
        <el-card class="timeline-card" shadow="never">
          <template #header>
            <div class="card-heading">
              <h3>{{ labels.timeline }}</h3>
              <span>{{ rescues.length }} {{ '\u6761\u8bb0\u5f55' }}</span>
            </div>
          </template>

          <el-timeline v-if="rescues.length">
            <el-timeline-item
              v-for="rescue in rescues"
              :key="rescue.id"
              :timestamp="formatDateTime(rescue.created_at)"
              placement="top"
            >
              <div class="timeline-item">
                <div class="timeline-item__head">
                  <el-tag type="success" effect="plain">{{ rescue.stage }}</el-tag>
                  <strong>{{ formatCost(rescue.cost) }}</strong>
                </div>
                <p>{{ rescue.content }}</p>
                <small>{{ rescue.handler_name }}</small>
              </div>
            </el-timeline-item>
          </el-timeline>
          <el-empty v-else :description="labels.emptyTimeline" />
        </el-card>

        <el-card class="record-card" shadow="never">
          <template #header>
            <div class="card-heading">
              <h3>{{ isRecorder ? labels.addRecord : labels.permissionTitle }}</h3>
              <el-tag v-if="!isRecorder" type="info">{{ '\u53ea\u8bfb' }}</el-tag>
            </div>
          </template>

          <el-alert
            v-if="!isRecorder"
            type="info"
            :closable="false"
            show-icon
            :title="labels.readOnly"
          />
          <template v-else>
            <el-alert
              v-if="availableStages.length === 0"
              class="stage-alert"
              type="warning"
              :closable="false"
              show-icon
              :title="labels.noStage"
            />
            <el-form
              ref="formRef"
              :model="recordForm"
              :rules="rules"
              label-position="top"
              :disabled="!canRecord"
              @submit.prevent="submitRecord"
            >
              <el-form-item :label="labels.stage" prop="stage">
                <el-select v-model="recordForm.stage" class="full-width">
                  <el-option
                    v-for="stage in RESCUE_STAGE_OPTIONS"
                    :key="stage"
                    :label="stage"
                    :value="stage"
                    :disabled="!availableStages.includes(stage)"
                  />
                </el-select>
              </el-form-item>
              <el-form-item :label="labels.content" prop="content">
                <el-input
                  v-model="recordForm.content"
                  type="textarea"
                  :rows="5"
                  maxlength="65535"
                  show-word-limit
                  :placeholder="'\u8bb0\u5f55\u5f53\u524d\u6551\u52a9\u60c5\u51b5'"
                />
              </el-form-item>
              <div class="record-grid">
                <el-form-item :label="labels.cost" prop="cost">
                  <el-input-number v-model="recordForm.cost" :min="0" :max="99999999.99" :precision="2" controls-position="right" class="full-width" />
                </el-form-item>
                <el-form-item :label="labels.handler" prop="handler_name">
                  <el-input v-model="recordForm.handler_name" maxlength="50" />
                </el-form-item>
              </div>
              <el-button
                type="primary"
                size="large"
                native-type="submit"
                class="submit-button"
                :loading="submitting"
                :disabled="!canRecord"
              >
                {{ labels.submit }}
              </el-button>
            </el-form>
          </template>
        </el-card>
      </div>
    </div>

    <el-empty v-else-if="!detailLoading" :description="labels.noSelection" />
  </section>
</template>

<style scoped>
.rescue-page {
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

.selector-card,
.timeline-card,
.record-card {
  border: 1px solid var(--wp-border);
  border-radius: 16px;
}

.selector-row {
  display: flex;
  gap: 16px;
  align-items: flex-end;
}

.selector-field {
  display: grid;
  width: min(520px, 100%);
  gap: 8px;
}

.selector-field label {
  color: var(--wp-text);
  font-size: 13px;
  font-weight: 700;
}

.selector-field :deep(.el-select) {
  width: 100%;
}

.rescue-workspace {
  display: grid;
  gap: 18px;
}

.animal-summary {
  display: flex;
  gap: 24px;
  align-items: flex-start;
  justify-content: space-between;
  padding: 22px 24px;
  border: 1px solid var(--wp-border);
  border-radius: 16px;
  background: var(--wp-surface);
}

.animal-summary p,
.animal-summary h3,
.animal-summary span {
  margin: 0;
}

.animal-summary p {
  color: var(--wp-muted);
  font-size: 12px;
}

.animal-summary h3 {
  margin: 4px 0 8px;
  color: var(--wp-text);
  font-size: 28px;
}

.animal-summary span {
  color: var(--wp-muted);
}

.summary-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}

.summary-item {
  padding: 18px 20px;
  border: 1px solid var(--wp-border);
  border-radius: 14px;
  background: var(--wp-surface);
}

.summary-item span,
.summary-item strong {
  display: block;
}

.summary-item span {
  color: var(--wp-muted);
  font-size: 13px;
}

.summary-item strong {
  margin-top: 8px;
  color: var(--wp-text);
  font-size: 22px;
}

.workspace-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.25fr) minmax(320px, 0.75fr);
  gap: 18px;
  align-items: start;
}

.card-heading {
  display: flex;
  gap: 12px;
  align-items: center;
  justify-content: space-between;
}

.card-heading h3 {
  margin: 0;
  color: var(--wp-text);
  font-size: 18px;
}

.card-heading span {
  color: var(--wp-muted);
  font-size: 12px;
}

.timeline-item {
  padding: 15px 16px;
  border: 1px solid var(--wp-border);
  border-radius: 12px;
  background: var(--wp-surface);
}

.timeline-item__head {
  display: flex;
  gap: 12px;
  align-items: center;
  justify-content: space-between;
}

.timeline-item__head strong {
  color: var(--wp-accent);
}

.timeline-item p {
  margin: 12px 0;
  color: var(--wp-muted);
  line-height: 1.7;
}

.timeline-item small {
  color: #64748b;
}

.stage-alert {
  margin-bottom: 16px;
}

.full-width {
  width: 100%;
}

.record-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.submit-button {
  width: 100%;
  min-height: 44px;
}

@media (max-width: 1080px) {
  .workspace-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 700px) {
  .selector-row,
  .animal-summary {
    align-items: flex-start;
    flex-direction: column;
  }

  .summary-grid,
  .record-grid {
    grid-template-columns: 1fr;
  }
}
</style>
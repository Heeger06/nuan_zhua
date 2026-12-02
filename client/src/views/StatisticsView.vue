<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import * as echarts from 'echarts/core';
import { BarChart, LineChart, PieChart } from 'echarts/charts';
import {
  AriaComponent,
  GridComponent,
  LegendComponent,
  TooltipComponent
} from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';

import { getStatistics } from '../api/statistics';
import { ANIMAL_STATUS } from '../constants/animals';

echarts.use([
  BarChart,
  LineChart,
  PieChart,
  AriaComponent,
  GridComponent,
  LegendComponent,
  TooltipComponent,
  CanvasRenderer
]);

const labels = {
  pageTitle: '\u6570\u636e\u7edf\u8ba1',
  pageDescription: '\u5b9e\u65f6\u67e5\u770b\u52a8\u7269\u72b6\u6001\u3001\u7269\u79cd\u6784\u6210\u548c\u6700\u8fd1\u516d\u4e2a\u6708\u7684\u4e0a\u62a5\u4e0e\u9886\u517b\u8d8b\u52bf\u3002',
  refresh: '\u5237\u65b0\u6570\u636e',
  totalAnimals: '\u52a8\u7269\u603b\u6570',
  recentAdoptions: '\u8fd1\u516d\u6708\u9886\u517b\u901a\u8fc7',
  currentMonthReports: '\u672c\u6708\u4e0a\u62a5',
  statusTitle: '\u52a8\u7269\u72b6\u6001\u5206\u5e03',
  speciesTitle: '\u7269\u79cd\u5360\u6bd4',
  trendTitle: '\u6708\u5ea6\u8d8b\u52bf',
  reports: '\u4e0a\u62a5\u91cf',
  adoptions: '\u9886\u517b\u901a\u8fc7\u91cf',
  noData: '\u6682\u65e0\u7edf\u8ba1\u6570\u636e',
  statusAria: '\u52a8\u7269\u72b6\u6001\u5206\u5e03\u67f1\u72b6\u56fe',
  speciesAria: '\u52a8\u7269\u7269\u79cd\u5360\u6bd4\u997c\u56fe',
  trendAria: '\u6700\u8fd1\u516d\u4e2a\u6708\u4e0a\u62a5\u91cf\u4e0e\u9886\u517b\u901a\u8fc7\u91cf\u6298\u7ebf\u56fe'
};

const loading = ref(false);
const statistics = ref(null);
const statusChartRef = ref();
const speciesChartRef = ref();
const trendChartRef = ref();
const charts = {
  status: null,
  species: null,
  trend: null
};

const palette = ['#0f766e', '#0d9488', '#14b8a6', '#d97706', '#f59e0b', '#64748b', '#b91c1c'];
const statusColors = Object.freeze({
  [ANIMAL_STATUS.PENDING_AUDIT]: '#d97706',
  [ANIMAL_STATUS.PENDING_RESCUE]: '#dc2626',
  [ANIMAL_STATUS.TREATING]: '#ea580c',
  [ANIMAL_STATUS.ADOPTABLE]: '#0f766e',
  [ANIMAL_STATUS.ADOPTED]: '#16a34a',
  [ANIMAL_STATUS.REJECTED]: '#64748b',
  [ANIMAL_STATUS.RELEASED]: '#475569'
});

const getStatusColor = (status, index = 0) => statusColors[status] || palette[index % palette.length];
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const totalAnimals = computed(() => {
  return statistics.value?.statusDistribution.reduce((sum, item) => sum + item.count, 0) || 0;
});

const recentAdoptions = computed(() => {
  return statistics.value?.monthlyTrend.reduce((sum, item) => sum + item.adoptions, 0) || 0;
});

const currentMonthReports = computed(() => {
  const trend = statistics.value?.monthlyTrend || [];
  return trend.at(-1)?.reports || 0;
});

const currentMonthAdoptions = computed(() => {
  const trend = statistics.value?.monthlyTrend || [];
  return trend.at(-1)?.adoptions || 0;
});

const trendTotals = computed(() => {
  return (statistics.value?.monthlyTrend || []).reduce((result, item) => ({
    reports: result.reports + item.reports,
    adoptions: result.adoptions + item.adoptions
  }), { reports: 0, adoptions: 0 });
});

const statusSummaryText = computed(() => {
  return (statistics.value?.statusDistribution || [])
    .map((item) => `${item.status}${item.count}\u5339`)
    .join('\uff0c') || labels.noData;
});

const speciesSummaryText = computed(() => {
  return (statistics.value?.speciesDistribution || [])
    .map((item) => `${item.species}${item.count}\u53ea`)
    .join('\uff0c') || labels.noData;
});

const getOrCreateChart = (element, key) => {
  if (!element) return null;
  if (!charts[key]) charts[key] = echarts.init(element);
  return charts[key];
};

const renderCharts = () => {
  const data = statistics.value;
  if (!data) return;

  const statusChart = getOrCreateChart(statusChartRef.value, 'status');
  statusChart?.setOption({
    animation: !reducedMotion,
    color: palette,
    aria: { enabled: true, description: labels.statusAria },
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    grid: { left: 88, right: 28, top: 20, bottom: 28 },
    xAxis: {
      type: 'value',
      minInterval: 1,
      axisLabel: { color: '#526b65' },
      splitLine: { lineStyle: { color: '#e5efec' } }
    },
    yAxis: {
      type: 'category',
      data: data.statusDistribution.map((item) => item.status),
      axisTick: { show: false },
      axisLine: { show: false },
      axisLabel: { color: '#16312c', fontWeight: 700 }
    },
    series: [{
      type: 'bar',
      data: data.statusDistribution.map((item, index) => ({
        value: item.count,
        itemStyle: { color: getStatusColor(item.status, index), borderRadius: [0, 8, 8, 0] }
      })),
      barMaxWidth: 24,
      label: { show: true, position: 'right', color: '#16312c', fontWeight: 700 }
    }]
  }, true);

  const speciesChart = getOrCreateChart(speciesChartRef.value, 'species');
  speciesChart?.setOption({
    animation: !reducedMotion,
    color: palette,
    aria: { enabled: true, description: labels.speciesAria },
    tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
    legend: { bottom: 0, textStyle: { color: '#526b65' } },
    series: [{
      type: 'pie',
      radius: ['44%', '68%'],
      center: ['50%', '43%'],
      avoidLabelOverlap: true,
      itemStyle: { borderColor: '#ffffff', borderWidth: 3 },
      label: { color: '#16312c', formatter: '{b}\n{c}' },
      data: data.speciesDistribution.map((item) => ({ name: item.species, value: item.count }))
    }]
  }, true);

  const trendChart = getOrCreateChart(trendChartRef.value, 'trend');
  trendChart?.setOption({
    animation: !reducedMotion,
    color: ['#d97706', '#0f766e'],
    aria: { enabled: true, description: labels.trendAria },
    tooltip: { trigger: 'axis' },
    legend: { top: 0, right: 0, textStyle: { color: '#526b65' } },
    grid: { left: 44, right: 28, top: 54, bottom: 34 },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: data.monthlyTrend.map((item) => item.month),
      axisTick: { show: false },
      axisLine: { lineStyle: { color: '#bcded8' } },
      axisLabel: { color: '#526b65' }
    },
    yAxis: {
      type: 'value',
      minInterval: 1,
      axisLabel: { color: '#526b65' },
      splitLine: { lineStyle: { color: '#e5efec' } }
    },
    series: [
      {
        name: labels.reports,
        type: 'line',
        smooth: true,
        symbolSize: 8,
        lineStyle: { width: 3 },
        areaStyle: { opacity: 0.08 },
        data: data.monthlyTrend.map((item) => item.reports)
      },
      {
        name: labels.adoptions,
        type: 'line',
        smooth: true,
        symbolSize: 8,
        lineStyle: { width: 3 },
        data: data.monthlyTrend.map((item) => item.adoptions)
      }
    ]
  }, true);
};

const resizeCharts = () => {
  Object.values(charts).forEach((chart) => chart?.resize());
};

const loadStatistics = async () => {
  loading.value = true;
  try {
    const response = await getStatistics();
    statistics.value = response.data;
    await nextTick();
    renderCharts();
  } catch (error) {
    statistics.value = null;
  } finally {
    loading.value = false;
  }
};

onMounted(() => {
  window.addEventListener('resize', resizeCharts);
  loadStatistics();
});

onBeforeUnmount(() => {
  window.removeEventListener('resize', resizeCharts);
  Object.values(charts).forEach((chart) => chart?.dispose());
});
</script>

<template>
  <section class="statistics-page">
    <header class="page-heading">
      <div>
        <p class="page-heading__eyebrow">Data Overview</p>
        <h2>{{ labels.pageTitle }}</h2>
        <p>{{ labels.pageDescription }}</p>
      </div>
      <el-button type="primary" size="large" :loading="loading" @click="loadStatistics">
        {{ labels.refresh }}
      </el-button>
    </header>

    <div v-if="statistics" v-loading="loading" class="statistics-content">
      <div class="summary-grid">
        <div class="summary-card">
          <span>{{ labels.totalAnimals }}</span>
          <strong>{{ totalAnimals }}</strong>
        </div>
        <div class="summary-card">
          <span>{{ labels.recentAdoptions }}</span>
          <strong>{{ recentAdoptions }}</strong>
        </div>
        <div class="summary-card">
          <span>{{ labels.currentMonthReports }}</span>
          <strong>{{ currentMonthReports }}</strong>
        </div>
        <div class="summary-card">
          <span>{{ '\u672c\u6708\u9886\u517b\u901a\u8fc7' }}</span>
          <strong>{{ currentMonthAdoptions }}</strong>
        </div>
      </div>

      <div class="chart-grid">
        <el-card class="chart-card" shadow="never">
          <template #header>
            <h3>{{ labels.statusTitle }}</h3>
          </template>
          <div ref="statusChartRef" class="chart" role="img" :aria-label="labels.statusAria" />
          <div class="chart-summary" aria-hidden="true">
            <span v-for="(item, index) in statistics.statusDistribution" :key="item.status">
              <i :style="{ backgroundColor: getStatusColor(item.status, index) }" />
              {{ item.status }} <strong>{{ item.count }}</strong>
            </span>
          </div>
          <p class="sr-only">{{ statusSummaryText }}</p>
        </el-card>

        <el-card class="chart-card" shadow="never">
          <template #header>
            <h3>{{ labels.speciesTitle }}</h3>
          </template>
          <div ref="speciesChartRef" class="chart" role="img" :aria-label="labels.speciesAria" />
          <p class="sr-only">{{ speciesSummaryText }}</p>
        </el-card>

        <el-card class="chart-card chart-card--wide" shadow="never">
          <template #header>
            <div class="chart-heading">
              <h3>{{ labels.trendTitle }}</h3>
              <span>{{ '\u8fd1\u516d\u6708\u4e0a\u62a5' }} {{ trendTotals.reports }} &middot; {{ '\u9886\u517b\u901a\u8fc7' }} {{ trendTotals.adoptions }}</span>
            </div>
          </template>
          <div ref="trendChartRef" class="chart chart--wide" role="img" :aria-label="labels.trendAria" />
        </el-card>
      </div>
    </div>

    <el-empty v-else-if="!loading" :description="labels.noData" />
  </section>
</template>

<style scoped>
.statistics-page {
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

.statistics-content {
  display: grid;
  gap: 18px;
}

.summary-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
}

.summary-card {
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

.chart-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18px;
}

.chart-card {
  border: 1px solid var(--wp-border);
  border-radius: 16px;
}

.chart-card--wide {
  grid-column: 1 / -1;
}

.chart-card :deep(.el-card__header) {
  border-bottom-color: var(--wp-border);
}

.chart-card h3 {
  margin: 0;
  color: var(--wp-text);
  font-size: 18px;
}

.chart {
  width: 100%;
  height: 320px;
}

.chart--wide {
  height: 340px;
}

.chart-heading {
  display: flex;
  gap: 12px;
  align-items: center;
  justify-content: space-between;
}

.chart-heading span {
  color: var(--wp-muted);
  font-size: 12px;
}

.chart-summary {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 14px;
  margin-top: 8px;
  color: var(--wp-muted);
  font-size: 12px;
}

.chart-summary span {
  display: inline-flex;
  gap: 6px;
  align-items: center;
}

.chart-summary i {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.chart-summary strong {
  color: var(--wp-text);
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  clip-path: inset(50%);
}

@media (max-width: 1000px) {
  .summary-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .chart-grid {
    grid-template-columns: 1fr;
  }

  .chart-card--wide {
    grid-column: auto;
  }
}

@media (max-width: 640px) {
  .page-heading {
    align-items: flex-start;
    flex-direction: column;
  }

  .summary-grid {
    grid-template-columns: 1fr;
  }

  .chart-heading {
    align-items: flex-start;
    flex-direction: column;
  }

  .chart,
  .chart--wide {
    height: 300px;
  }
}
</style>
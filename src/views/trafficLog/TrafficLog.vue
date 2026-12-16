<template>

  <div class="trafficlog-container">


    


    <div class="trafficlog-inner">

      <div v-if="loading || (!error && trafficData.length)" class="traffic-summary" :class="{ 'content-skeleton': loading }">
        <div v-for="metric in usageSummary" :key="metric.label">
          <span>{{ $t('trafficLog.' + metric.label) }}</span>
          <strong v-if="!loading">{{ metric.bytes == null ? '—' : formatTraffic(metric.bytes) }}</strong>
          <span v-else class="content-skeleton-block"></span>
        </div>
      </div>

      <!-- 流量图表卡片 -->

      <div class="dashboard-card chart-card">

        <div class="card-header">

          <h2 class="card-title">{{ $t('trafficLog.trafficChart') }}</h2>

          <div v-if="TRAFFICLOG_CONFIG.sumDailyTraffic" class="chart-toggle-buttons">
            <button @click="toggleDataView(false)" :class="{ active: !showOriginalData }">
              <span class="">{{ $t('trafficLog.deductedTraffic') }}</span>
            </button>
            <button @click="toggleDataView(true)" :class="{ active: showOriginalData }">
              <span class="">{{ $t('trafficLog.actualTraffic') }}</span>
            </button>
          </div>
        </div>

        <div class="card-body">

          <!-- 加载状态 -->

          <div v-if="loading" class="traffic-chart chart-placeholder content-skeleton" role="status" :aria-label="$t('trafficLog.loadingTraffic')">
            <div v-for="n in 5" :key="n" class="content-skeleton-block"></div>
          </div>

          

          <!-- 加载错误 -->

          <div v-else-if="error" class="error-container">

            <IconAlertCircle :size="48" class="error-icon" />

            <p>{{ $t('trafficLog.errorLoadingTraffic') }}</p>

          </div>

          

          <!-- 数据为空 -->

          <div v-else-if="!trafficData.length" class="empty-container">

            <IconFileOff :size="48" class="empty-icon" />

            <p>{{ $t('trafficLog.noTrafficData') }}</p>

          </div>

          

          <!-- 流量图表 -->

          <div v-else ref="chartRef" class="traffic-chart"></div>

        </div>

      </div>

      

      <!-- 流量数据列表 -->

      <div v-if="TRAFFICLOG_CONFIG.showTrafficTable" class="dashboard-card">

        <div class="card-header">

          <h2 class="card-title">{{ $t('trafficLog.title') }}</h2>

        </div>

        <div class="card-body">

          <!-- 加载状态 -->

          <div v-if="loading" class="traffic-placeholder content-skeleton" role="status" :aria-label="$t('trafficLog.loadingTraffic')">
            <div v-for="n in 5" :key="n" aria-hidden="true">
              <span v-for="j in 6" :key="j" class="content-skeleton-block"></span>
            </div>
          </div>

          

          <!-- 加载错误 -->

          <div v-else-if="error" class="error-container">

            <IconAlertCircle :size="48" class="error-icon" />

            <p>{{ $t('trafficLog.errorLoadingTraffic') }}</p>

            <button class="retry-button" @click="fetchTrafficData">

              {{ $t('trafficLog.retry') }}

            </button>

          </div>

          

          <!-- 数据为空 -->

          <div v-else-if="!trafficData.length" class="empty-container">

            <IconFileOff :size="48" class="empty-icon" />

            <p>{{ $t('trafficLog.noTrafficData') }}</p>

          </div>

          

          <!-- 流量数据表格 -->

          <div v-else class="traffic-table-container">

            <div class="traffic-compact">
              <div class="traffic-columns"><span>{{ $t('trafficLog.date') }}</span><span>{{ $t('trafficLog.actualTraffic') }}</span><span>{{ $t('trafficLog.deductedTraffic') }}</span></div>
              <details v-for="(item, index) in trafficData" :key="item.record_at + '-' + index">
                <summary class="traffic-columns">
                  <span>{{ formatDate(item.record_at) }}</span>
                  <span>{{ formatTraffic(Number(item.u) + Number(item.d)) }}</span>
                  <strong>{{ formatTraffic((Number(item.u) + Number(item.d)) * Number(item.server_rate)) }}</strong>
                  <IconChevronDown :size="15" />
                </summary>
                <div class="traffic-breakdown">
                  <span>{{ $t('trafficLog.uploadTraffic') }}<b>{{ formatTraffic(item.u) }}</b></span>
                  <span>{{ $t('trafficLog.downloadTraffic') }}<b>{{ formatTraffic(item.d) }}</b></span>
                  <span>{{ $t('trafficLog.serverRate') }}<b>×{{ item.server_rate }}</b></span>
                </div>
              </details>
            </div>
            <table class="traffic-table">

              <thead>

                <tr>

                  <th>{{ $t('trafficLog.date') }}</th>

                  <th>{{ $t('trafficLog.uploadTraffic') }}</th>

                  <th>{{ $t('trafficLog.downloadTraffic') }}</th>

                  <th>{{ $t('trafficLog.totalTraffic') }}</th>

                  <th>{{ $t('trafficLog.serverRate') }}</th>

                  <th>{{ $t('trafficLog.deductedTraffic') }}</th>

                </tr>

              </thead>

              <tbody>

                <tr v-for="(item, index) in trafficData" :key="index">

                  <td><span class="cell-label">{{ $t('trafficLog.date') }}</span>{{ formatDate(item.record_at) }}</td>

                  <td><span class="cell-label">{{ $t('trafficLog.uploadTraffic') }}</span>{{ formatTraffic(item.u) }}</td>

                  <td><span class="cell-label">{{ $t('trafficLog.downloadTraffic') }}</span>{{ formatTraffic(item.d) }}</td>

                  <td><span class="cell-label">{{ $t('trafficLog.totalTraffic') }}</span>{{ formatTraffic(Number(item.u) + Number(item.d)) }}</td>

                  <td><span class="cell-label">{{ $t('trafficLog.serverRate') }}</span>{{ item.server_rate }}x</td>

                  <td><span class="cell-label">{{ $t('trafficLog.deductedTraffic') }}</span>{{ formatTraffic((Number(item.u) + Number(item.d)) * parseFloat(item.server_rate)) }}</td>

                </tr>

              </tbody>

            </table>

          </div>

        </div>

      </div>

    </div>

  </div>

</template>



<script setup>

import { ref, computed, onMounted, onUnmounted, watch, nextTick } from 'vue';

import { useI18n } from 'vue-i18n';

import { IconAlertCircle, IconFileOff, IconChevronDown } from '@tabler/icons-vue';

import { getTrafficLog } from '@/api/trafficLog';

import { formatTraffic, formatDate } from '@/utils/formatters';

import { TRAFFICLOG_CONFIG } from '@/utils/baseConfig';



import { use, init } from 'echarts/core';
import { LineChart } from 'echarts/charts';
import { GridComponent, LegendComponent, TooltipComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';

import { createDebouncedUpdate } from '@/utils/componentLifecycle';



const { t } = useI18n();

// 僅註冊流量圖實際需要的 ECharts 模組，避免載入完整圖表庫拖慢訪問速度。
use([LineChart, GridComponent, LegendComponent, TooltipComponent, CanvasRenderer]);





const trafficData = ref([]);
const today = ref(new Date().setHours(0, 0, 0, 0));
const refreshDay = () => { today.value = new Date().setHours(0, 0, 0, 0); };
const usageSummary = computed(() => {
  const start = new Date(today.value);
  start.setDate(start.getDate() - 6);
  const days = new Map();
  for (const row of trafficData.value) {
    const day = new Date(row.record_at * 1000).setHours(0, 0, 0, 0);
    if (day < start.getTime() || day > today.value || !Number.isFinite(day)) continue;
    const bytes = Number(row.u) + Number(row.d);
    if (Number.isFinite(bytes)) days.set(day, (days.get(day) || 0) + bytes);
  }
  const total = [...days.values()].reduce((sum, bytes) => sum + bytes, 0);
  return [
    { label: 'todayUsage', bytes: days.get(today.value) },
    { label: 'weekUsage', bytes: days.size ? total : null },
    { label: 'dailyMean', bytes: days.size ? total / days.size : null }
  ];
});

const loading = ref(true);

const error = ref(false);

const chartRef = ref(null);

let chartInstance = null;

const showOriginalData = ref(false); // false: 显示倍率后, true: 显示实际


const fetchTrafficData = async () => {

  refreshDay();
  loading.value = true;

  error.value = false;

  

  try {

    const response = await getTrafficLog();

    if (response && response.data) {

      trafficData.value = response.data.sort((a, b) => b.record_at - a.record_at);

      

      if (TRAFFICLOG_CONFIG.daysToShow > 0) {

        const uniqueDates = [...new Set(trafficData.value.map(item => {

          const date = new Date(item.record_at * 1000);

          return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;

        }))];

        

        if (uniqueDates.length > TRAFFICLOG_CONFIG.daysToShow) {

          const datesToKeep = uniqueDates.slice(0, TRAFFICLOG_CONFIG.daysToShow);

          trafficData.value = trafficData.value.filter(item => {

            const date = new Date(item.record_at * 1000);

            const dateStr = `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;

            return datesToKeep.includes(dateStr);

          });

        }

      }

    } else {

      trafficData.value = [];

    }

  } catch (err) {

    console.error('Failed to fetch traffic data:', err);

    error.value = true;

  } finally {

    loading.value = false;

  }

};

const toggleDataView = (showOriginal) => {
  showOriginalData.value = showOriginal;
  initChart();
};


const initChart = () => {

  if (chartInstance) {

    chartInstance.dispose();

  }

  

  if (!chartRef.value || trafficData.value.length === 0) return;

  

  chartInstance = init(chartRef.value);

  

  const themeColor = getComputedStyle(document.documentElement).getPropertyValue('--theme-color').trim() || '#355cc2';

  

  const dates = [];

  const uploadData = [];

  const downloadData = [];

  const totalData = [];

  let sortedData;

  if (TRAFFICLOG_CONFIG.sumDailyTraffic) {
    // 对图表数据相同日期的流量合并
    const dailyTraffic = {};
    trafficData.value.forEach(item => {
      const recordDate = item.record_at;
      if (!dailyTraffic[recordDate]) {
        dailyTraffic[recordDate] = {
          record_at: recordDate,
          u: 0,
          d: 0,
        };
      }
      if (showOriginalData.value) {
        dailyTraffic[recordDate].u += item.u;
        dailyTraffic[recordDate].d += item.d;
      } else {
        dailyTraffic[recordDate].u += item.u * parseFloat(item.server_rate);
        dailyTraffic[recordDate].d += item.d * parseFloat(item.server_rate);
      }
    });
    sortedData = Object.values(dailyTraffic).slice(0, 30);
  }else {
    sortedData = [...trafficData.value].slice(0, 30).reverse();
  }

  

  sortedData.forEach(item => {

    dates.push(formatDate(item.record_at));

    const upload = parseFloat((item.u / (1024 * 1024 * 1024)).toFixed(2));

    const download = parseFloat((item.d / (1024 * 1024 * 1024)).toFixed(2));

    uploadData.push(upload);

    downloadData.push(download);

    totalData.push(parseFloat((upload + download).toFixed(2)));

  });

  

  const option = {

    tooltip: {

      trigger: 'axis',

      formatter: function (params) {

        let result = params[0].name + '<br/>';

        params.forEach(param => {

          let value = param.value + ' GB';

          result += param.marker + ' ' + param.seriesName + ': ' + value + '<br/>';

        });

        return result;

      }

    },

    legend: {

      data: [t('trafficLog.uploadTraffic'), t('trafficLog.downloadTraffic'), t('trafficLog.totalTraffic')],

      bottom: 0,
      itemWidth: 16,
      itemGap: 8,
      formatter: name => name.replace(/ Traffic$/, ''),
      textStyle: {

        color: getComputedStyle(document.documentElement).getPropertyValue('--text-color').trim() || '#333333'

      }

    },

    grid: {

      left: '3%',

      right: '4%',

      bottom: '38px',

      top: '16px',

      containLabel: true

    },

    xAxis: {

      type: 'category',

      boundaryGap: false,

      data: dates,

      axisLabel: {

        rotate: 0,
        hideOverlap: true,
        formatter: date => date.replace(/^\d{4}[/-]/, ''),

        interval: 'auto',

        color: getComputedStyle(document.documentElement).getPropertyValue('--text-color').trim() || '#333333'

      },

      axisLine: {

        lineStyle: {

          color: getComputedStyle(document.documentElement).getPropertyValue('--border-color').trim() || '#e8e8e8'

        }

      },

      splitLine: {

        lineStyle: {

          color: getComputedStyle(document.documentElement).getPropertyValue('--border-color').trim() || '#e8e8e8'

        }

      }

    },

    yAxis: {

      type: 'value',

      axisLabel: {

        formatter: '{value} GB',

        color: getComputedStyle(document.documentElement).getPropertyValue('--text-color').trim() || '#333333'

      },

      axisLine: {

        lineStyle: {

          color: getComputedStyle(document.documentElement).getPropertyValue('--border-color').trim() || '#e8e8e8'

        }

      },

      splitLine: {

        lineStyle: {

          color: getComputedStyle(document.documentElement).getPropertyValue('--border-color').trim() || '#e8e8e8'

        }

      }

    },

    series: [

      {

        name: t('trafficLog.uploadTraffic'),

        type: 'line',

        stack: 'Total',

        smooth: true,

        lineStyle: {

          width: 2

        },

        showSymbol: false,

        areaStyle: {

          opacity: 0.2

        },

        emphasis: {

          focus: 'series'

        },

        data: uploadData,

        color: '#36AD47' 
      },

      {

        name: t('trafficLog.downloadTraffic'),

        type: 'line',

        stack: 'Total',

        smooth: true,

        lineStyle: {

          width: 2

        },

        showSymbol: false,

        areaStyle: {

          opacity: 0.2

        },

        emphasis: {

          focus: 'series'

        },

        data: downloadData,

        color: '#4080FF' 
      },

      {

        name: t('trafficLog.totalTraffic'),

        type: 'line',

        smooth: true,

        lineStyle: {

          width: 3

        },

        showSymbol: false,

        emphasis: {

          focus: 'series'

        },

        data: totalData,

        color: themeColor 
      }

    ]

  };

  

  chartInstance.setOption(option);

  



};



const handleResize = () => {

  if (chartInstance) {

    chartInstance.resize();

  }

};



const debouncedResize = createDebouncedUpdate(handleResize, 200);



watch(trafficData, () => {

  if (!loading.value && !error.value && trafficData.value.length > 0) {

    nextTick(() => {

      initChart();

    });

  }

}, { deep: true });



let themeObserver = null;


let isInitialThemeLoad = true;
const setupThemeObserver = () => {

  if (themeObserver) {

    themeObserver.disconnect();

  }

  

  let debounceTimer = null;

  themeObserver = new MutationObserver(() => {
    if (isInitialThemeLoad) {
      return;
    }
    clearTimeout(debounceTimer);

    debounceTimer = setTimeout(() => {

      nextTick(() => {

        if (chartInstance && chartRef.value) {

          initChart();

        }

      });

    }, 300); 
  });

  

  themeObserver.observe(document.documentElement, {

    attributes: true,

    attributeFilter: ['class', 'style'] 
  });
  // 防抖
  setTimeout(() => {
    isInitialThemeLoad = false;
  }, 800);
};



onMounted(() => {
  document.addEventListener('visibilitychange', refreshDay);



  fetchTrafficData();

  setupThemeObserver();

  

  window.addEventListener('resize', debouncedResize);

});



onUnmounted(() => {
  document.removeEventListener('visibilitychange', refreshDay);

  if (chartInstance) {

    chartInstance.dispose();

    chartInstance = null;

  }

  window.removeEventListener('resize', debouncedResize);

  

  if (themeObserver) {

    themeObserver.disconnect();

    themeObserver = null;

  }

});




</script>



<style lang="scss" scoped>

.trafficlog-container {

  padding: 20px;

  padding-bottom: 80px; 

  display: flex;

  justify-content: center;

  

  .cell-label { display: none; }
  .trafficlog-inner {

    width: 100%;

    max-width: 1200px;

  }

  

  .welcome-card {

    margin-bottom: 24px;

  }

  

  .chart-card {

    margin-bottom: 24px;

    

    .traffic-chart {

      height: 320px;

      width: 100%;

      

      @media (max-width: 768px) {

        height: clamp(190px, 27svh, 244px);

      }

    }
  }

  .chart-toggle-buttons {
    display: flex;
    gap: 10px;

    button {
      display: flex;
      align-items: center;
      gap: 6px;
      background-color: rgba(var(--theme-color-rgb), 0.05);
      border: 1px solid var(--border-color);
      border-radius: 20px;
      padding: 8px 16px;
      font-size: 14px;
      font-weight: 500;
      cursor: pointer;
      transition: all 0.3s ease;
      color: var(--text-color);

      &:hover {
        background-color: rgba(var(--theme-color-rgb), 0.1);
        transform: translateY(-1px);
        border-color: rgba(var(--theme-color-rgb), 0.2);
      }

      &.active {
        background-color: rgba(var(--theme-color-rgb), 0.15);
        color: var(--theme-color);
        border-color: var(--theme-color);
        font-weight: 600;
      }
    }
  }

  

  .dashboard-card {

    background-color: var(--card-bg-color);

    border-radius: 12px;

    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.05);

    padding: 20px;

    margin-bottom: 24px;

    border: 1px solid var(--border-color);

    transition: all 0.3s ease;

    

    &:hover {

      border-color: rgba(var(--theme-color-rgb), 0.3);

    }

    

    .card-header {

      display: flex;

      justify-content: space-between;

      align-items: center;

      margin-bottom: 15px;

      flex-wrap: wrap;
      gap: 6px;

      .card-title {

        font-size: 18px;

        font-weight: 600;

        margin: 0;

      }

    }

  }

  

  .formula-card {

    background-color: rgba(var(--theme-color-rgb), 0.05);

    border-radius: 8px;

    padding: 12px 16px;

    margin-top: 16px;

    

    .formula-title {

      font-weight: 600;

      margin-bottom: 8px;

    }

    

    .formula-content {

      font-family: inherit;

      padding: 8px;

      background-color: rgba(0, 0, 0, 0.03);

      border-radius: 4px;

    }

  }

  

  .loading-container, .error-container, .empty-container {

    display: flex;

    flex-direction: column;

    align-items: center;

    justify-content: center;

    padding: 40px 0;

    

    p {

      margin-top: 16px;

      color: var(--secondary-text-color);

    }

  }

  

  .loading-spinner {

    width: 40px;

    height: 40px;

    border: 4px solid rgba(var(--theme-color-rgb), 0.1);

    border-left-color: var(--theme-color);

    border-radius: 50%;

    animation: spin 1s linear infinite;

  }

  

  @keyframes spin {

    100% {

      transform: rotate(360deg);

    }

  }

  

  .error-icon, .empty-icon {

    color: var(--secondary-text-color);

    opacity: 0.7;

  }

  

  .retry-button {

    margin-top: 16px;

    padding: 8px 16px;

    background-color: var(--theme-color);

    color: white;

    border: none;

    border-radius: 4px;

    cursor: pointer;

    font-weight: 500;

    transition: background-color 0.2s;

    

    &:hover {

      background-color: rgba(var(--theme-color-rgb), 0.8);

    }

  }

  

  .traffic-table-container {

    overflow-x: auto;

    margin-top: 12px;

    -webkit-overflow-scrolling: touch; 

    

    .traffic-table {

      width: 100%;

      min-width: 650px; 

      border-collapse: collapse;

      

      th, td {

        padding: 12px 16px;

        text-align: left;

        border-bottom: 1px solid var(--border-color);

        white-space: nowrap; 

      }

      

      th {

        font-weight: 600;

        color: var(--secondary-text-color);

        background-color: rgba(0, 0, 0, 0.02);

      }

      

      tr:last-child td {

        border-bottom: none;

      }

      

      tr:hover td {

        background-color: rgba(var(--theme-color-rgb), 0.05);

      }

      

      @media (max-width: 768px) {

        th, td {

          padding: 8px 6px;

          font-size: 0.85em;

        }

      }

    }

  }

}


@media (max-width: 768px) {
  .trafficlog-container {
    padding: 0;
    .trafficlog-inner { min-width: 0; }
    .dashboard-card {
      padding: 14px; margin-bottom: 12px;
      .card-header { margin-bottom: 10px; .card-title { font-size: 16px; } }
    }
    .traffic-table-container {
      margin-top: 0;
      .traffic-table { display: none; }
      .traffic-compact {
        display: block; font-size: 13px; font-variant-numeric: tabular-nums;
        .traffic-columns { display: grid; grid-template-columns: 1.25fr 1fr 1fr 16px; gap: 6px; align-items: center; }
        > .traffic-columns { color: var(--secondary-text-color); font-size: 12px; padding-block: 6px; }
        details + details { border-top: 1px solid var(--border-color); }
        summary { min-height: 46px; list-style: none; cursor: pointer; }
        summary::-webkit-details-marker { display: none; }
        strong { color: var(--accent-ink, var(--theme-color)); }
        details[open] svg { transform: rotate(180deg); }
        .traffic-breakdown { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; margin-bottom: 8px; padding: 10px; background: rgba(var(--theme-color-rgb), .055); border-radius: 10px; }
        b { display: block; margin-top: 4px; }
      }
    }
  }
}
 .traffic-compact { display: none; }
.traffic-summary, .traffic-placeholder { display: grid; gap: 12px; margin-bottom: 16px; }
.chart-placeholder {
  display: flex; flex-direction: column; justify-content: space-around; padding: 8px 0;
  > div { height: 16px; width: 100%; }
  > div:first-child { width: 28%; align-self: center; }
  > div:last-child { width: 85%; }
}
.traffic-placeholder > div {
  display: grid; grid-template-columns: repeat(6, 1fr); align-items: center; min-height: 34px;
  span { width: 68%; height: 14px; }
  @media (max-width: 768px) {
    grid-template-columns: 1.25fr 1fr 1fr 16px; gap: 6px;
    span:nth-child(n+4) { display: none; }
  }
}
.traffic-summary {
  grid-template-columns: repeat(3, minmax(0, 1fr));
  > div { padding: 18px; display: grid; gap: 8px; background: var(--card-background); border: 1px solid var(--border-color); border-radius: 14px; }
  span { color: var(--secondary-text-color); font-size: 14px; }
  strong { font-size: 22px; color: var(--text-color); font-variant-numeric: tabular-nums; }
  > div:first-child strong { color: var(--accent-ink, var(--theme-color)); }
  .content-skeleton-block { width: 70%; height: 1.5em; }
  @media (max-width: 768px) {
    gap: 6px; margin-bottom: 12px;
    > div { padding: 12px 8px; }
    span { font-size: 12px; }
    strong { font-size: clamp(13px, 3.9vw, 18px); }
  }
}
</style> 

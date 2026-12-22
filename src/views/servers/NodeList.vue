<template>

  <div class="nodes-container">

    <!-- 域名授权验证提示 - 如果不需要域名授权功能，移除此组件即可 -->



    

    <div class="nodes-inner">

      <!-- 欢迎卡片 -->

      <div v-if="false" class="dashboard-card welcome-card">

        <div class="card-header">

          <h2 class="card-title">{{ $t('nodes.welcome.title') || '节点列表' }}</h2>

        </div>

        <div class="card-body">

          <p>{{ $t('nodes.welcome.description') || '查看并使用可用的服务器节点' }}</p>

        </div>

      </div>

      

      <!-- 节点列表状态 -->

      <div v-if="loading" class="nodes-content content-skeleton" role="status" :aria-label="$t('nodes.loading')">
        <div class="node-summary-bar" aria-hidden="true">
          <div class="content-skeleton-block"></div>
          <div class="content-skeleton-block"></div>
          <div class="content-skeleton-block"></div>
        </div>
        <div ref="skeletonGrid" class="node-items" aria-hidden="true">
          <div v-for="i in skeletonCount" :key="i" class="node-item content-skeleton-block">
            <div class="node-card-top">
              <div class="node-meta">
                <span class="node-status"></span>
                <div class="node-info">
                  <div class="skeleton-name">
                    <span class="node-flag"></span>
                    <span class="skeleton-label"></span>
                  </div>
                  <div v-if="showNodeDetails" class="node-host"></div>
                </div>
              </div>
              <div v-if="canOpenNodeDetail" class="node-actions"></div>
            </div>
            <div class="node-tags">
              <span v-if="showNodeRate" class="node-tag"></span>
              <span class="node-tag"></span>
            </div>
          </div>
        </div>
      </div>

      

      <!-- 错误提示 -->

      <div v-else-if="error" class="nodes-error">

        <IconAlertTriangle :size="48" class="error-icon" />

        <p>{{ error }}</p>

        <button class="retry-button" @click="fetchNodes">{{ $t('common.retry') || '重试' }}</button>

      </div>

      

      <!-- 节点列表内容 -->

      <div v-else-if="nodes.length > 0" class="nodes-content" :class="{ returning }">

        <div class="node-summary-bar" aria-live="polite">
          <span class="node-summary-tag" :title="$t('site.siteOnlineDevicesHint')">
            <IconUsers :size="16" />
            <span class="summary-label">{{ $t('site.siteOnlineDevices') }}</span>
            <span class="node-summary-count">{{ siteOnlineDevices ?? '—' }}</span>
          </span>
          <a
            class="node-probe-link"
            href="https://m.zinc.run"
            target="_blank"
            rel="noopener noreferrer"
            :aria-label="$t('site.openProbe')"
          >
            <IconExternalLink :size="16" />
            <span>{{ $t('site.openProbe') }}</span>
            <span class="probe-short">{{ $t('site.probeShort') }}</span>
          </a>
          <div ref="filterRoot" class="node-filter" @focusout="leaveFilter">
            <button ref="filterTrigger" type="button" class="node-filter-trigger" :value="planId"
              aria-haspopup="menu" :aria-expanded="filterOpen" aria-controls="node-plan-options"
              :aria-label="[$t('nodes.planFilter'), filterLabel, displayNodes.length].join(' ')"
              @click="filterOpen ? closeFilter() : openFilter()"
              @keydown.esc="closeFilter" @keydown.down.prevent="openFilter()" @keydown.up.prevent="openFilter(true)">
              <IconServer :size="16" aria-hidden="true" />
              <span>{{ filterLabel }}</span>
              <strong>{{ displayNodes.length }}</strong>
              <IconChevronDown class="filter-chevron" :size="15" aria-hidden="true" />
            </button>
            <Transition name="dropdown-fade">
              <div v-if="filterOpen" id="node-plan-options" role="menu" class="node-plan-menu"
                :aria-label="$t('nodes.planFilter')" @keydown="moveFilterFocus">
                <button v-for="option in filterOptions" :key="option.id" type="button" role="menuitemradio"
                  :aria-checked="option.id === planId" :value="option.id" tabindex="-1"
                  :disabled="!!option.id && membershipMissing" @click="selectFilter(option.id)">
                  <IconCheck v-if="option.id === planId" :size="16" aria-hidden="true" />
                  <span>{{ option.name }}</span>
                  <strong>{{ option.count }}</strong>
                </button>
              </div>
            </Transition>
          </div>
        </div>

        <div v-if="plansFailed || membershipMissing" class="node-filter-message" role="status">
          {{ $t('shop.nodesFailed') }}
          <button v-if="plansFailed" type="button" @click="fetchPlanOptions">{{ $t('common.retry') }}</button>
        </div>
        <div v-if="planId && (membershipMissing || !displayNodes.length)" class="node-filter-message">
          <span v-if="!membershipMissing">{{ $t('nodes.noNodes') }}</span>
          <button type="button" @click="planId = ''">{{ $t('nodes.allNodes') }}</button>
        </div>
        <div v-else ref="nodeGrid" class="node-items" :style="{ '--node-content-width': requiredWidth + 'px' }">

          <div v-for="node in displayNodes" :key="node.id" class="node-item">
            <div class="node-card-top">
              <div class="node-meta">
                <div class="node-status" :class="{ warning: node.traffic_status, offline: !node.traffic_status && node.is_online !== 1 }"
                  :title="node.traffic_status ? t('site.traffic_' + node.traffic_status) : (node.is_online === 1 ? 'Online' : 'Offline')">
                  <div class="status-indicator" :class="{ online: !node.traffic_status && node.is_online === 1 }"></div>
                </div>

                <div class="node-info">
                  <h3 class="node-name" :title="node.displayName.label">
                    <img v-if="node.displayName.flag" :src="node.displayName.flag" alt="" class="node-flag">
                    {{ node.displayName.label }}
                  </h3>
                  <p class="node-host" v-if="showNodeDetails">{{ node.host }}:{{ node.port }}</p>
                </div>
              </div>

              <div v-if="canOpenNodeDetail" class="node-actions">
                <button class="more-btn" @pointerenter="prepareDetail(node, $event)" @pointerleave="cancelPreparation"
                        @click="openNodeDetail(node)" :aria-label="$t('site.viewStatus')">
                  <IconDotsVertical :size="18" />
                </button>
              </div>
            </div>

            <div class="node-tags">
              <span class="node-tag rate-tag" v-if="showNodeRate && node.rate != null && node.rate !== ''">x{{ node.rate }}</span>
              <span class="node-tag type-tag">{{ node.type }}</span>
              <span v-for="(tag, index) in node.tags" :key="index" class="node-tag">
                {{ tag }}
              </span>
            </div>
          </div>

        </div>

      </div>

      

      <!-- 空状态 -->

      <div v-else class="nodes-empty">

        <IconServer :size="48" class="empty-icon" />

        <p>{{ $t('nodes.noNodes') || '暂无可用节点' }}</p>

      </div>

    </div>

    

    <!-- 节点详情模态框 -->

    <NodeDetailModal 

      v-if="canOpenNodeDetail"

      :show="showDetailModal" 

      :node="selectedNode" 

      :machine-detail="selectedMachineDetail"

      :machine-loading="machineDetailLoading"

      :machine-error="machineDetailError"

      :related-nodes="selectedRelatedNodes"

      @close="closeNodeDetail"

    />

  </div>

</template>



<script setup>
import { localizeText } from '@/utils/localizedContent';

import { ref, computed, nextTick, onActivated, onDeactivated, onUnmounted, inject, watch } from 'vue';

import { onClickOutside, useMediaQuery, useResizeObserver, useWindowSize } from '@vueuse/core';
import { useRoute, useRouter } from 'vue-router';
import { fetchPlans } from '@/api/shop';
import { useI18n } from 'vue-i18n';

import { 

  IconAlertTriangle,

  IconServer,

  IconUsers,
  IconChevronDown,
  IconCheck,

  IconDotsVertical,

  IconExternalLink

} from '@tabler/icons-vue';

import { guestCacheTTL, guestSnapshot } from '@/api/client/guestCache';
import { useOnlineDevices } from '@/composables/useOnlineDevices';
import { fetchNodeMachine, fetchServerNodes } from '@/api/servers';


import { NODES_CONFIG } from '@/utils/baseConfig';
import { formatNodeName, formatNodeTags, nodeLabel } from '@/utils/formatters';

import NodeDetailModal from '@/components/common/NodeDetailModal.vue';
import { useAuthStore } from '@/stores';



const { t, locale } = useI18n();
const translateContent = value => localizeText(value, locale.value);

const $toast = inject('$toast');



const auth = useAuthStore();

const loading = ref(true);
const { height } = useWindowSize();
const compactCards = useMediaQuery('(width < 768px)');
const skeletonGrid = ref(null);
const skeletonColumns = ref(1);
const skeletonRowHeight = ref(120);
useResizeObserver(skeletonGrid, ([{ target }]) => {
  const style = getComputedStyle(target);
  skeletonRowHeight.value = target.firstElementChild.offsetHeight + parseFloat(style.rowGap);
  skeletonColumns.value = style.gridTemplateColumns.split(' ').length;
});
const skeletonCount = computed(() => {
  const columns = skeletonColumns.value;
  // Reserve one row for the page header and summary. Include the grid gap in each row.
  const rowHeight = skeletonRowHeight.value;
  return columns * Math.max(1, Math.ceil(height.value / rowHeight) - 1);
});

const error = ref('');

const nodes = ref([]);
const route = useRoute();
const router = useRouter();
const plans = ref([]);
const plansFailed = ref(false);
const planId = computed({
  get: () => typeof route.query.plan === 'string' ? route.query.plan : '',
  set: id => router.replace({ path: route.path, query: { ...route.query, plan: id || undefined } })
});
const membershipMissing = computed(() => nodes.value.some(node => !Array.isArray(node.plan_ids)));
const filterRoot = ref(null);
const filterTrigger = ref(null);
const filterOpen = ref(false);
const filterOptions = computed(() => {
  const counts = new Map();
  if (!membershipMissing.value) {
    for (const node of nodes.value) {
      for (const id of node.plan_ids) counts.set(String(id), (counts.get(String(id)) || 0) + 1);
    }
  }
  return [
    { id: '', name: t('nodes.allNodes'), count: nodes.value.length },
    ...plans.value.map(plan => ({
      id: String(plan.id), name: plan.name,
      count: membershipMissing.value ? '—' : counts.get(String(plan.id)) || 0
    }))
  ];
});
const filterLabel = computed(() => filterOptions.value.find(option => option.id === planId.value)?.name || t('nodes.planFilter'));
async function openFilter(last = false) {
  filterOpen.value = true;
  await nextTick();
  const items = filterRoot.value?.querySelectorAll('[role="menuitemradio"]:enabled');
  if (!items?.length) return;
  const selected = Array.from(items).find(item => item.value === planId.value);
  (last ? items[items.length - 1] : selected || items[0]).focus({ preventScroll: true });
  filterRoot.value.querySelector(':focus')?.scrollIntoView({ block: 'nearest' });
}
function closeFilter() {
  filterOpen.value = false;
  filterTrigger.value?.focus({ preventScroll: true });
}
function leaveFilter(event) {
  if (event.relatedTarget && !filterRoot.value.contains(event.relatedTarget)) filterOpen.value = false;
}
function selectFilter(id) {
  closeFilter();
  if (planId.value !== id) planId.value = id;
}
function moveFilterFocus(event) {
  if (event.key === 'Escape') {
    event.stopPropagation();
    closeFilter();
    return;
  }
  const items = Array.from(event.currentTarget.querySelectorAll('button:enabled'));
  const current = items.indexOf(event.target);
  const next = { ArrowDown: current + 1, ArrowUp: current - 1, Home: 0, End: items.length - 1 }[event.key];
  if (next === undefined) return;
  event.preventDefault();
  items[(next + items.length) % items.length].focus();
}
onClickOutside(filterRoot, () => { filterOpen.value = false; });
let fetchingPlans = false;
let plansFreshUntil = 0;
const fetchPlanOptions = async () => {
  if (fetchingPlans || Date.now() < plansFreshUntil) return;
  fetchingPlans = true;
  const snapshot = guestSnapshot('plans');
  if (!plans.value.length && Array.isArray(snapshot.value)) plans.value = snapshot.value;
  plansFailed.value = false;
  try {
    const { data } = await fetchPlans();
    if (!Array.isArray(data)) throw new Error();
    snapshot.save(data);
    plans.value = data;
    plansFreshUntil = Date.now() + guestCacheTTL['/guest/plan/fetch?pricing_quote=1'];
  } catch {
    plansFailed.value = true;
  } finally {
    fetchingPlans = false;
  }
};
const filteredNodes = computed(() => {
  if (!planId.value) return nodes.value;
  if (membershipMissing.value) return [];
  return nodes.value.filter(node => node.plan_ids.some(id => String(id) === planId.value));
});
const displayNodes = computed(() => filteredNodes.value.map(node => ({
  ...node, displayName: formatNodeName(translateContent(nodeLabel(node, showNodeRate.value))), tags: formatNodeTags(node)
})));

const showNodeDetails = ref(NODES_CONFIG.showNodeDetails); 
const showNodeRate = ref(NODES_CONFIG.showNodeRate);

const canOpenNodeDetail = NODES_CONFIG.allowViewNodeInfo;


// Measure intrinsic line widths only when the content or typography changes.
// CSS handles each resize, including the sidebar transition, without a JS loop.
const nodeGrid = ref(null);
const requiredWidth = ref(0);
function measureNodeLines() {
  const grid = nodeGrid.value;
  if (!grid?.isConnected || !grid.clientWidth) return;
  const range = document.createRange();
  let widest = 0;
  for (const line of grid.querySelectorAll('.node-name, .node-tags')) {
    range.selectNodeContents(line);
    const chrome = line.closest('.node-item').offsetWidth - line.clientWidth;
    widest = Math.max(widest, chrome + range.getBoundingClientRect().width);
  }
  // Keep fluid card padding in CSS so resizing within a breakpoint needs no remeasure.
  const padding = parseFloat(getComputedStyle(grid.firstElementChild).paddingInlineStart);
  requiredWidth.value = Math.ceil(widest - 2 * padding) + 2;
}
watch([nodeGrid, displayNodes, compactCards], measureNodeLines, { flush: 'post' });
onActivated(() => document.fonts.ready.then(measureNodeLines));

const { count: siteOnlineDevices, update: updateSiteDevices } = useOnlineDevices('site');

const showDetailModal = ref(false);

const selectedNode = ref(null);
const selectedMachineDetail = ref(null);
const machineDetailLoading = ref(false);
const machineDetailError = ref('');

const getMachineId = (node) => node?.machine_id ?? node?.machine?.id ?? null;

const selectedRelatedNodes = computed(() => {
  if (!selectedNode.value) {
    return [];
  }

  const apiRelatedNodes = selectedMachineDetail.value?.related_nodes;

  if (Array.isArray(apiRelatedNodes) && apiRelatedNodes.length > 0) {
    return apiRelatedNodes;
  }

  const machineId = getMachineId(selectedNode.value);

  if (!machineId) {
    return [selectedNode.value];
  }

  return nodes.value.filter(node => Number(getMachineId(node)) === Number(machineId));
});



let prepareTimer;
let preparedId;
let preparedAt;
function cancelPreparation() {
  clearTimeout(prepareTimer);
  if (!showDetailModal.value && preparedId != null) {
    preparedId = null;
    detailController?.abort();
    selectedMachineDetail.value = null;
  }
}
function prepareDetail(node, event) {
  if (event.pointerType !== 'mouse' || !auth.isLoggedIn || !node.id || showDetailModal.value) return;
  cancelPreparation();
  prepareTimer = setTimeout(() => {
    if (!auth.isLoggedIn || showDetailModal.value) return;
    preparedId = node.id;
    preparedAt = Date.now();
    fetchNodeMachineDetail(node);
  }, 150);
}

const openNodeDetail = (node) => {
  if (!canOpenNodeDetail) return;

  clearTimeout(prepareTimer);
  const reuse = auth.isLoggedIn && preparedId === node.id && Date.now() - preparedAt < 5000 &&
    (machineDetailLoading.value || selectedMachineDetail.value?.machine);
  preparedId = null;
  selectedNode.value = node;
  if (!reuse) selectedMachineDetail.value = null;
  machineDetailError.value = '';

  showDetailModal.value = true;
  if (auth.isLoggedIn && !reuse) fetchNodeMachineDetail(node);

};



let detailController;
let detailSequence = 0;
const closeNodeDetail = () => {
  clearTimeout(prepareTimer);
  preparedId = null;
  selectedMachineDetail.value = null;
  detailSequence += 1;
  detailController?.abort();
  showDetailModal.value = false;
  machineDetailLoading.value = false;
};

const fetchNodeMachineDetail = async node => {
  if (!node?.id) return;
  detailController?.abort();
  const controller = new AbortController();
  detailController = controller;
  const sequence = ++detailSequence;
  machineDetailLoading.value = true;
  try {
    const result = await fetchNodeMachine(node.id, { signal: controller.signal });
    if (sequence === detailSequence && !controller.signal.aborted) selectedMachineDetail.value = result?.data || null;
  } catch (err) {
    if (showDetailModal.value && sequence === detailSequence && !controller.signal.aborted && err.code !== 'ERR_CANCELED') {
      machineDetailError.value = err.response?.message || err.message || t('site.statusError');
    }
  } finally {
    if (sequence === detailSequence) machineDetailLoading.value = false;
  }
};
onUnmounted(closeNodeDetail);
watch(() => auth.token, (_, previous) => {
  if (!previous) return;
  closeNodeDetail();
  selectedMachineDetail.value = null;
});

const returning = ref(false);
let active = false;
let fetching = false;
let freshUntil = 0;

const fetchNodes = async () => {
  if (fetching || Date.now() < freshUntil) return;
  fetching = true;
  const snapshot = guestSnapshot('nodes');
  if (!freshUntil && Array.isArray(snapshot.value?.data)) {
    nodes.value = snapshot.value.data;
    updateSiteDevices(snapshot.value);
  }
  loading.value = !freshUntil && !nodes.value.length;
  error.value = '';
  try {
    const result = await fetchServerNodes();
    if (!Array.isArray(result?.data)) throw new Error(t('common.networkError'));
    snapshot.save({ data: result.data, online_devices: result.online_devices });
    nodes.value = result.data;
    updateSiteDevices(result);
    freshUntil = Date.now() + guestCacheTTL['/guest/server/fetch'];
  } catch (err) {
    const message = err.response?.message || err.message || t('common.networkError');
    if (!nodes.value.length) error.value = message;
    if (active) $toast?.showToast.error(message);
  } finally {
    fetching = false;
    loading.value = false;
  }
};

onActivated(() => {
  active = true;
  fetchPlanOptions();
  fetchNodes();
});

onDeactivated(() => {
  filterOpen.value = false;
  active = false;
  returning.value = !!freshUntil;
  closeNodeDetail();
  selectedNode.value = null;
  selectedMachineDetail.value = null;
});

</script>



<style lang="scss" scoped>

.content-skeleton {
  .node-summary-bar > div {
    height: 40px;
    border-radius: 10px;
    &:first-child { width: 136px; }
    &:nth-child(2) { width: 7rem; }
    @container nodes (max-width: 672px) {
      &:first-child { width: 98px; }
      &:nth-child(2) { width: 3.5rem; }
    }
  }

  .node-item :is(.node-status, .node-flag, .skeleton-label, .node-host, .node-tag) {
    background: var(--content-skeleton-color);
    border: 0;
    box-shadow: none;
  }

  .skeleton-name {
    display: flex;
    align-items: center;
    height: 23px;
  }

  .skeleton-label {
    width: min(62%, 6rem);
    height: 14px;
    border-radius: 4px;
  }

  .node-item:nth-child(3n) .skeleton-label { width: min(48%, 4.5rem); }
  .node-host { width: 75%; height: 1.4em; border-radius: 4px; }
  .node-actions::before {
    content: '';
    width: 4px;
    height: 16px;
    border-radius: 4px;
    background: var(--content-skeleton-color);
  }

  .node-tag { width: 2.25rem; }
  .node-tag:last-child { width: 3.25rem; }
}

// The route owns movement. When data arrives only the placeholders change.
@media (prefers-reduced-motion: no-preference) {
  .nodes-content.content-skeleton {
    animation: placeholder-in var(--motion-fast) ease-out 120ms backwards;
  }

  .nodes-content:not(.content-skeleton, .returning) :is(.node-meta, .node-actions, .node-tags, .node-summary-bar) {
    animation: nodes-in var(--motion-content) ease-out;
  }
}

@keyframes placeholder-in { from { opacity: 0; } }
@keyframes nodes-in { from { opacity: .35; } }

.nodes-container {
  container: nodes / inline-size;

  --node-page-muted: #64748b;
  --text-muted: var(--node-page-muted);

  position: relative;
  color: var(--text-color);
  padding: 20px;

  @media (max-width: 768px) {
    padding: 0;
  }

}



.nodes-inner {


  margin: 0 auto;

}





.dashboard-card {

  background-color: var(--card-bg);

  border-radius: 12px;

  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.05);

  padding: 20px;

  margin-bottom: 24px;

  border: 1px solid var(--border-color);

  transition: all 0.3s ease;

  position: relative;

  

  &:hover {

    box-shadow: 0 4px 15px rgba(0, 0, 0, 0.08);

    border-color: rgba(var(--theme-color-rgb), 0.3);

  }

  

  .card-header {

    display: flex;

    justify-content: space-between;

    align-items: center;

    margin-bottom: 15px;

    

    .card-title {

      font-size: 18px;

      font-weight: 600;

      margin: 0;

    }

  }

  

  .card-body {

    p {

      color: var(--text-muted);

      margin: 0;

      line-height: 1.5;

    }

  }

}



.welcome-card {

  margin-bottom: 24px;

}





.nodes-content {

  display: flex;

  flex-direction: column;

  gap: 1.5rem;

  width: 100%;

  margin: 0 auto;

  padding: 18px 20px 20px;

  border: 1px solid rgba(var(--text-color-rgb), 0.08);

  border-radius: 22px;

  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.24), rgba(255, 255, 255, 0.08)),
    rgba(var(--card-background-rgb), 0.08);

  backdrop-filter: none;

  -webkit-backdrop-filter: none;

  box-sizing: border-box;

}



:global(body.dark-theme .nodes-content) {
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.08), rgba(255, 255, 255, 0.025)),
    rgba(25, 25, 26, 0.08);
  border-color: rgba(255, 255, 255, 0.1);
}

:global(body.dark-theme .nodes-container) {
  --node-page-muted: rgba(226, 232, 240, 0.72);
  --text-muted: var(--node-page-muted);
}

.node-summary-bar {
  position: relative;
  z-index: 2;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto 204px;
  align-items: center;
  gap: 12px;
  min-height: 40px;
  margin: 0 0 2px;
}

.node-filter {
  position: relative;
  grid-column: 3;
  min-width: 0;
}
.node-summary-tag,
.node-filter-trigger,
.node-probe-link {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 40px;
  border-radius: 10px;
  font-family: inherit;
  font-size: 13px;
  font-weight: 600;
  line-height: 20px;
  white-space: nowrap;
}
.node-filter-trigger {
  width: 100%;
  cursor: pointer;
  min-width: 0;
  padding: 0 12px;
  border: 1px solid var(--border-color);
  background: var(--card-background);
  color: var(--text-color);
  transition: none;
  span { flex: 1; text-align: left; overflow: hidden; text-overflow: ellipsis; }
  svg, strong { flex: none; color: var(--secondary-text-color); }
  &:hover, &[aria-expanded="true"] { border-color: rgba(var(--theme-color-rgb), .35); }
  &[aria-expanded="true"] .filter-chevron { color: var(--theme-color); rotate: 180deg; }
  &:focus-visible { outline: 2px solid var(--theme-color); outline-offset: 2px; }
}
.node-plan-menu {
  position: absolute;
  inset: calc(100% + 6px) 0 auto auto;
  box-sizing: border-box;
  width: min(264px, 100vw - 40px);
  max-height: min(390px, 100dvh - 260px);
  min-height: 92px;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 6px;
  border: 1px solid var(--border-color);
  border-radius: 16px;
  background: var(--card-background);
  box-shadow: 0 12px 36px rgba(18, 32, 62, .13), 0 2px 6px rgba(18, 32, 62, .06);
  button {
    width: 100%; min-height: 40px; padding: 7px 10px;
    display: grid; align-items: center; gap: 8px;
    grid-template-columns: 16px minmax(0, 1fr) auto;
    font: inherit; font-size: 14px; text-align: left;
    border: 0; border-radius: 10px; cursor: pointer;
    background: transparent; color: var(--text-color);
    span { grid-column: 2; overflow-wrap: anywhere; }
    strong { font-size: 12px; font-weight: 600; font-variant-numeric: tabular-nums; color: var(--secondary-text-color); }
    &:disabled { opacity: .5; cursor: default; }
    &:enabled:hover { background: rgba(var(--text-color-rgb), .05); }
    &[aria-checked="true"] {
      font-weight: 600; background: rgba(var(--theme-color-rgb), .1);
      color: var(--accent-ink, var(--theme-color));
      strong { color: inherit; }
    }
    &:focus-visible { outline: 2px solid var(--theme-color); outline-offset: -2px; }
    @media (max-width: 768px) { min-height: 44px; }
  }
  button:first-child { margin-bottom: 6px; position: relative; }
  button:first-child:not(:only-child)::after {
    content: ''; position: absolute; inset: auto 10px -4px; height: 1px;
    background: var(--border-color);
  }
}
.node-filter-message {
  text-align: center; font-size: 14px; color: var(--secondary-text-color); padding: 14px;
  button { cursor: pointer; background: transparent; border: none; color: var(--accent-ink, var(--theme-color)); }
}
.node-summary-tag,
.node-probe-link {
  padding: 0 16px 0 12px;
  border: 1px solid var(--border-color);
  background-color: rgba(var(--card-background-rgb), .5);
}
.node-summary-tag {
  justify-self: start;
  color: var(--text-color);
}
.node-probe-link {
  grid-column: 2;
  justify-self: end;
  color: var(--secondary-text-color);
  text-decoration: none;
  transition: border-color .2s ease, background-color .2s ease;
  &:hover {
    border-color: rgba(var(--theme-color-rgb), .34);
    background-color: rgba(var(--theme-color-rgb), .1);
  }
}
.node-summary-count { color: var(--theme-color); }
.node-summary-count,
.node-filter-trigger strong {
  font-size: 14px;
  font-weight: 750;
  font-variant-numeric: tabular-nums;
}
.node-summary-tag svg,
.node-probe-link svg {
  flex: none;
  width: 16px;
  height: 16px;
  padding: 4px;
  border-radius: 7px;
  background-color: rgba(var(--theme-color-rgb), .1);
  box-sizing: content-box;
}

:global(body.dark-theme .node-summary-tag) {
  border-color: rgba(var(--theme-color-rgb), 0.26);
  background-color: rgba(31, 35, 41, 0.78);
  color: rgba(255, 255, 255, 0.82);
  box-shadow: none;
}

:global(body.dark-theme .node-summary-count) {
  color: var(--theme-color);
}

:global(body.dark-theme .node-summary-tag svg) {
  background-color: rgba(var(--theme-color-rgb), 0.16);
  color: var(--theme-color);
}

:global(body.dark-theme .node-probe-link) {
  border-color: rgba(255, 255, 255, 0.12);
  background-color: rgba(31, 35, 41, 0.82);
  color: rgba(255, 255, 255, 0.82);
  box-shadow: none;
}

:global(body.dark-theme .node-probe-link:hover) {
  border-color: rgba(var(--theme-color-rgb), 0.34);
  background-color: rgba(var(--theme-color-rgb), 0.16);
  color: #ffffff;
  box-shadow: none;
}

.node-items {
  --node-gap: clamp(12px, 2vw + 1px, 16px);
  --node-inset: 12px;
  // Only placeholders use the estimate. Loaded cards use the widest name or tag row.
  --node-required: calc(var(--node-content-width, 252px) + 2 * var(--node-inset));
  --node-min: max(var(--node-required), (100% - 3 * var(--node-gap)) / 4);
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, var(--node-min)), 1fr));
  gap: var(--node-gap);
}



.node-item {

  display: flex;

  align-items: center;

  padding: 1rem 1.25rem;

  border-radius: 12px;

  background-color: var(--card-bg);

  transition: all 0.25s ease;

  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);

  border: 1px solid var(--border-color);

  

  &:hover {

    transform: translateY(-2px);

    box-shadow: 0 6px 12px rgba(0, 0, 0, 0.08);

    border-color: rgba(var(--theme-color-rgb), 0.3);

  }

  

  .node-status {

    margin-right: 1rem;

    

    .status-indicator {

      width: 12px;

      height: 12px;

      border-radius: 50%;

      background-color: #ccc;

      position: relative;

      

      &.online {

        background-color: #4caf50;

        box-shadow: 0 0 0 rgba(76, 175, 80, 0.4);

        animation: pulse 2s infinite;

      }

    }

  }

  

  .node-info {

    flex: 1;

    overflow: hidden;

    

    .node-tags {

      display: flex;

      flex-wrap: wrap;

      gap: 0.5rem;

      margin-bottom: 0.5rem;

      

      .node-tag {

        font-size: 0.75rem;

        padding: 0.2rem 0.5rem;

        border-radius: 4px;

        background-color: rgba(var(--theme-color-rgb), 0.1);

        color: var(--theme-color);

        

        &.rate-tag {

          background-color: rgba(76, 175, 80, 0.1);

          color: #4caf50;

          font-weight: 600;

        }

        

        &.type-tag {

          background-color: rgba(33, 150, 243, 0.1);

          color: #2196f3;

        }

      }

    }

    

    .node-name {

      font-size: 1rem;

      font-weight: 600;

      margin: 0 0 0.35rem;

      color: var(--text-color);

      line-height: 1.4;

      overflow: hidden;

      text-overflow: ellipsis;

      display: -webkit-box;

      -webkit-line-clamp: 2;

      line-clamp: 2;

      -webkit-box-orient: vertical;

    }

    

    .node-host {

      font-size: 0.8rem;

      color: var(--text-muted);

      margin: 0;

    }

  }

  

  .node-actions {

    display: flex;

    align-items: center;

    margin-left: 12px;

    

    .more-btn {

      background: none;

      border: none;

      width: 32px;

      height: 32px;

      border-radius: 50%;

      display: flex;

      align-items: center;

      justify-content: center;

      color: var(--text-muted);

      cursor: pointer;

      transition: all 0.2s ease;

      

      &:hover {

        background-color: rgba(var(--theme-color-rgb), 0.1);

        color: var(--theme-color);

      }

    }

  }

}






.nodes-error,

.nodes-empty {

  display: flex;

  flex-direction: column;

  align-items: center;

  justify-content: center;

  padding: 3rem 1rem;

  text-align: center;

  border-radius: 28px;

  overflow: hidden;

  

  p {

    margin-top: 1rem;

    color: var(--text-muted);

    font-size: 1.1rem;

  }

  

  .error-icon, 

  .empty-icon {

    color: var(--text-muted);

    opacity: 0.7;

  }

}



.retry-button {

  margin-top: 1.5rem;

  height: 40px;

  min-width: 120px;

  padding: 0 16px;

  display: flex;

  align-items: center;

  justify-content: center;

  gap: 8px;

  border-radius: 8px;

  background-color: rgba(var(--theme-color-rgb), 0.85);

  color: white;

  font-weight: 500;

  font-size: 14px;

  border: 1px solid rgba(var(--theme-color-rgb), 0.3);

  box-shadow: 0 8px 20px rgba(var(--theme-color-rgb), 0.25);

  cursor: pointer;

  transition: all 0.3s ease;

  backdrop-filter: blur(8px);

  -webkit-backdrop-filter: blur(8px);

  

  &:hover {

    transform: translateY(-2px);

    box-shadow: 0 10px 25px rgba(var(--theme-color-rgb), 0.35);

    background-color: rgba(var(--theme-color-rgb), 0.95);

  }

  

  &:active {

    transform: translateY(0);

    box-shadow: 0 5px 15px rgba(var(--theme-color-rgb), 0.3);

  }

}





@keyframes pulse {

  0% {

    box-shadow: 0 0 0 0 rgba(var(--status-pulse-rgb, 76, 175, 80), 0.4);

  }

  70% {

    box-shadow: 0 0 0 8px rgba(var(--status-pulse-rgb, 76, 175, 80), 0);

  }

  100% {

    box-shadow: 0 0 0 0 rgba(var(--status-pulse-rgb, 76, 175, 80), 0);

  }

}





.dashboard-card,
.node-item,
.nodes-error,
.nodes-empty {
  background-color: var(--card-background);
  border: 1px solid var(--card-border-color, var(--border-color));
  box-shadow: none;
}

.dashboard-card:hover,
.node-item:hover {
  border-color: var(--card-hover-border-color, var(--theme-color));
  box-shadow: none;
  transform: none;
}

.node-item {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  grid-template-areas:
    "status tags actions"
    ". name actions"
    ". host actions";
  align-items: start;
  column-gap: 12px;
  row-gap: 10px;
  min-height: 112px;
  padding: 18px 20px;
}

.node-status {
  grid-area: status;
  padding-top: 3px;
  margin-right: 0;
}

.node-status .status-indicator {
  width: 10px;
  height: 10px;
}

.node-info {
  display: contents;
}

.node-tags {
  grid-area: tags;
  align-items: center;
  gap: 6px;
  margin-bottom: 0;
  min-width: 0;
}

.node-tag {
  display: inline-flex;
  align-items: center;
  min-height: 24px;
  padding: 0 8px;
  border: 1px solid rgba(var(--theme-color-rgb), 0.18);
  border-radius: 6px;
  font-size: 12px;
  line-height: 1;
}

.node-name {
  grid-area: name;
  margin: 0;
  font-size: 15px;
  line-height: 1.45;
}

.node-host {
  grid-area: host;
  margin: -2px 0 0;
  font-size: 12px;
  line-height: 1.4;
}

.node-actions {
  grid-area: actions;
  align-self: start;
  margin-left: 0;
}

.more-btn {
  border-radius: 8px;
}

.more-btn,
.retry-button {
  box-shadow: none;
  backdrop-filter: none;
  -webkit-backdrop-filter: none;
}

.more-btn:hover,
.retry-button:hover {
  box-shadow: none;
  transform: none;
}

.status-indicator.online {
  box-shadow: none;
  animation: none;
}

.node-item {
  display: flex;
  min-height: 108px;
  padding: 18px;
  flex-direction: column;
  justify-content: space-between;
  gap: 16px;
}

.node-card-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 4px;
  min-width: 0;
}

.node-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.node-status {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  margin: 0;
  padding: 0;
  border: 1px solid var(--card-border-color, var(--border-color));
  border-radius: 7px;
  background-color: var(--card-background);
  flex: 0 0 auto;
}

.node-status .status-indicator {
  width: 10px;
  height: 10px;
}

.node-tags {
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
  min-height: 26px;
  flex-wrap: wrap;
}

.node-tag {
  justify-content: center;
  min-height: 24px;
  padding: 0 9px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0;
  white-space: nowrap;
}

.node-info {
  display: block;
  min-width: 0;
}

.node-name {
  margin: 0;
  font-size: 15px;
  font-weight: 650;
  line-height: 1.4;
  color: var(--heading-color, var(--text-color));
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.node-host {
  margin: 6px 0 0;
  color: var(--text-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.more-btn {
  width: 30px;
  height: 30px;
  color: var(--text-muted);
  border-radius: 8px;
}

.more-btn:hover {
  background-color: var(--card-hover-background, rgba(var(--theme-color-rgb), 0.08));
  color: var(--theme-color);
}

/* Final node card composition. Keep this block last to neutralize older layout rules above. */
.nodes-container .node-items {
  position: relative;
  z-index: 1;
}

.nodes-container .node-item {
  position: relative !important;
  display: flex !important;
  min-height: 0;
  padding: var(--node-gap) var(--node-inset);
  flex-direction: column !important;
  justify-content: flex-start;
  align-items: stretch !important;
  gap: clamp(8px, 3vw - 8px, 14px);
  border-radius: 14px;
  background-color: var(--card-background);
}

.nodes-container .node-card-top {
  display: flex !important;
  align-items: flex-start;
  justify-content: space-between;
  width: 100%;
  min-width: 0;
}

.nodes-container .node-meta {
  display: flex !important;
  flex: 1;
  align-items: flex-start;
  min-width: 0;
  gap: 5px;
}

.nodes-container .node-status {
  display: inline-flex !important;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  margin: 0;
  flex: 0 0 28px;
  border: 1px solid rgba(76, 175, 80, 0.22);
  border-radius: 8px;
  background-color: rgba(76, 175, 80, 0.08);
}

.nodes-container .status-indicator {
  width: 10px;
  height: 10px;
  border-radius: 999px;
  background-color: #a8adb5;
}

.nodes-container .status-indicator.online {
  background-color: #58b957;
  animation: none;
  box-shadow: none;
}

.nodes-container .node-status.warning {
  border-color: rgba(217, 119, 6, 0.28);
  background-color: rgba(245, 158, 11, 0.14);
}

.nodes-container .node-status.warning .status-indicator {
  --status-pulse-rgb: 245, 158, 11;
  background-color: #f59e0b;
  animation: pulse 2s infinite;
}

@media (prefers-reduced-motion: reduce) {
  .nodes-container .node-status.warning .status-indicator { animation: none; }
}

.nodes-container .node-status.offline {
  border-color: rgba(239, 68, 68, 0.22);
  background-color: rgba(239, 68, 68, 0.08);
}

.nodes-container .node-status.offline .status-indicator {
  --status-pulse-rgb: 239, 68, 68;
  background-color: #ef4444;
  animation: pulse 2s infinite;
}

.nodes-container .node-tags {
  display: flex !important;
  align-items: center;
  gap: 6px;
  min-width: 0;
  min-height: 24px;
  margin: 0;
  flex-wrap: nowrap;
  overflow-x: auto;
  scrollbar-width: none;
}

.nodes-container .node-tag {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 24px;
  min-height: 24px;
  padding: 0 7px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
  background-color: rgba(var(--theme-color-rgb), 0.08);
  border: 1px solid rgba(var(--theme-color-rgb), 0.18);
  color: var(--theme-color);
}

.nodes-container .node-tag.rate-tag {
  background-color: rgba(76, 175, 80, 0.1) !important;
  border-color: rgba(76, 175, 80, 0.28) !important;
  color: #3f9d43 !important;
}

.nodes-container .node-tag.type-tag {
  background-color: rgba(33, 150, 243, 0.09) !important;
  border-color: rgba(33, 150, 243, 0.24) !important;
  color: #2f72e5 !important;
}

.nodes-container .node-actions {
  position: static !important;
  flex: 0 0 32px;
  display: flex !important;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  margin: 0 -8px 0 0 !important;
}

.nodes-container .more-btn {
  display: inline-flex !important;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  padding: 0;
  border-radius: 8px;
  color: var(--node-page-muted, rgba(226, 232, 240, 0.72));
  background-color: transparent;
  border: 0 !important;
}

.nodes-container .more-btn svg {
  color: currentColor !important;
  stroke: currentColor !important;
}

.nodes-container .more-btn:hover {
  background-color: var(--card-hover-background, rgba(var(--theme-color-rgb), 0.08));
  color: var(--theme-color);
}

.nodes-container .node-info {
  display: block !important;
  flex: 1;
  min-width: 0;
  padding: 0;
}

.nodes-container .node-item .node-name {
  display: block;
  margin: 0;
  color: var(--heading-color, var(--text-color));
  font-size: 14px;
  letter-spacing: -0.45px;
  font-weight: 650;
  line-height: 1.45;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.nodes-container .node-flag {
  width: 20px;
  height: 14px;
  margin-inline-end: 2px;
  vertical-align: -2px;
  object-fit: cover;
  border-radius: 2px;
  box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.08);
}

.nodes-container .node-host {
  display: block;
  margin: 7px 0 0;
  color: var(--text-muted);
  font-size: 12px;
  line-height: 1.4;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.probe-short { display: none; }
@container nodes (max-width: 672px) {
  .node-summary-bar {
    gap: 6px;
    grid-template-columns: minmax(max-content, 1fr) auto minmax(0, 180px);
  }
  .node-summary-bar :is(.node-summary-tag, .node-filter-trigger, .node-probe-link) { gap: 4px; padding: 0 8px; font-size: 12px; }
  .node-summary-bar .node-summary-tag svg, .node-summary-bar .node-probe-link svg { padding: 0; background: none; }
  .node-probe-link span:not(.probe-short) { display: none; }
  .node-probe-link .probe-short { display: inline; }
}
@container nodes (max-width: 382px) {
  .node-probe-link svg { display: none; }
}
@container nodes (max-width: 347px) {
  .node-filter-trigger svg:first-child { display: none; }
  .node-summary-bar .node-filter-trigger { padding-inline: 5px; }
  .node-summary-bar .node-summary-tag { padding: 0 5px; }
}
@container nodes (max-width: 322px) {
  .node-summary-tag svg { display: none; }
  .content-skeleton .node-summary-bar > div:first-child { width: 76px; }
}
@media (width < 768px) {
  .nodes-container .nodes-content {
    padding-inline: 12px;
  }

  .node-items { --node-inset: var(--node-gap); }
  .content-skeleton .node-items { --node-content-width: 223px; }

  .nodes-container .node-card-top {
    align-items: center;
    gap: 0;
  }

  .nodes-container .node-meta {
    align-items: center;
  }

  .nodes-container .node-status {
    width: 22px;
    height: 22px;
    flex-basis: 22px;
  }


  .nodes-container .node-tags { gap: 4px; }
  .nodes-container .node-tag { padding-inline: 5px; }

}

@media (width < 350px) {
  .nodes-container .node-item .node-name { font-size: 13px; }
}

</style> 

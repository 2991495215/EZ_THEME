<template>

  <div class="shop-container">

    <div class="shop-inner">

      <!-- 欢迎卡片 -->

      <div v-if="false" class="dashboard-card welcome-card">

        <div class="card-header">

          <h2 class="card-title">{{ $t('shop.title') }}</h2>

        </div>

        <div class="card-body">

          <p>{{ $t('shop.description') }}</p>

        </div>

      </div>

      

      <!-- 套餐统计卡片组 -->

      <div class="stats-grid" v-if="false">

        <div class="stats-card animate-card">

          <div class="stats-icon">

            <IconRocket :size="32" />

          </div>

          <div class="stats-info">

            <div class="stats-value">{{ $t('shop.stats.global_nodes') }}</div>

            <div class="stats-label">{{ $t('shop.stats.global_nodes_desc') }}</div>

          </div>

        </div>

        

        <div class="stats-card animate-card">

          <div class="stats-icon">

            <IconBolt :size="32" />

          </div>

          <div class="stats-info">

            <div class="stats-value">{{ $t('shop.stats.speed') }}</div>

            <div class="stats-label">{{ $t('shop.stats.speed_desc') }}</div>

          </div>

        </div>

        

        <div class="stats-card animate-card">

          <div class="stats-icon">

            <IconDeviceTv :size="32" />

          </div>

          <div class="stats-info">

            <div class="stats-value">{{ $t('shop.stats.streaming') }}</div>

            <div class="stats-label">{{ $t('shop.stats.streaming_desc') }}</div>

          </div>

        </div>

        

        <div class="stats-card animate-card">

          <div class="stats-icon">

            <IconDevices :size="32" />

          </div>

          <div class="stats-info">

            <div class="stats-value">{{ $t('shop.stats.devices') }}</div>

            <div class="stats-label">{{ $t('shop.stats.devices_desc') }}</div>

          </div>

        </div>

      </div>

      

      <!-- 筛选选项卡 - 设计成圆形切换按钮 -->

      <div class="filter-toggle-container">

        <div class="filter-toggle-wrapper">

          <div

            v-for="filter in filters"

            :key="`${filter.value}-${currentLanguage}`"

            class="filter-option"

            :class="{ 'active': selectedFilter === filter.value }"

            @click="setFilter(filter.value)"

          >

            <div class="option-icon">

              <IconCircleCheck v-if="selectedFilter === filter.value" />

              <IconCircle v-else />

            </div>

            <span class="option-text">{{ $t(`shop.filter.${filter.value}`) }}</span>

          </div>

        </div>

      </div>

      

      <!-- 套餐列表 -->

      <div v-if="refreshFailed" class="no-plans-message" role="alert">
        <p>{{ $t('shop.refresh_error') }}</p>
        <button class="btn-reset-filter" type="button" @click="refreshShop">{{ $t('common.retry') }}</button>
      </div>

      <div class="plans-wrapper" :class="{ 'one-time': selectedFilter === 'onetime' }">

        <!-- 无结果提示 -->

        <div class="no-plans-message" v-if="!refreshFailed && !loading.plans && filteredPlans.length === 0">

          <IconInfoCircle :size="48" class="info-icon" />

          <h3>{{ $t('shop.no_plans_found') }}</h3>

          <p>{{ $t('shop.try_different_filter') }}</p>

          <button class="btn-reset-filter" @click="selectedFilter = selectedFilter === 'recurring' ? 'onetime' : 'recurring'">

            {{ $t('shop.reset_filter') }}

          </button>

        </div>

        

        <!-- Match the current catalogue while the plan request is pending. -->
        <div v-else-if="loading.plans" v-for="(rows, index) in (selectedFilter === 'recurring' ? [6, 6, 7, 7] : [6, 6])"
          :key="'skeleton-' + index" class="plan-card content-skeleton" aria-hidden="true">
          <div class="card-header">
            <div class="card-title"><div class="content-skeleton-block"></div></div>
            <div class="card-badge content-skeleton-block"></div>
          </div>
          <div class="card-body">
            <div class="plan-price">
              <div class="price-row">
                <div class="price-placeholder">
                  <div class="amount content-skeleton-block"></div>
                  <div class="period content-skeleton-block"></div>
                </div>
              </div>
              <div v-if="!SHOP_CONFIG.hidePeriodTabs" class="supported-periods">
                <div class="period-labels">
                  <div v-for="j in (selectedFilter === 'recurring' ? 2 : 1)" :key="j" class="period-tag content-skeleton-block"></div>
                </div>
              </div>
            </div>
            <div v-if="selectedFilter === 'recurring' && SHOP_CONFIG.enableDiscountCalculation" class="discount-calculation">
              <div class="discount-info"><div class="content-skeleton-block"></div></div>
            </div>
            <div class="plan-features">
              <div v-for="j in rows" :key="j" class="feature-item">
                <div class="feature-icon content-skeleton-block"></div>
                <span><i class="content-skeleton-block"></i></span>
              </div>
            </div>
            <div class="plan-actions">
              <div v-for="i in 2" :key="i" class="skeleton-button content-skeleton-block"></div>
            </div>
          </div>
        </div>

        <div class="plan-card" v-else v-for="plan in filteredPlans" :key="plan.id">

          <div class="card-header">

            <h2 class="card-title">{{ plan.name }}</h2>

            <div class="card-badge glassmorphism stock-plenty" v-if="plan.capacity_limit >= SHOP_CONFIG.lowStockThreshold || plan.capacity_limit === null">

              <IconBox :size="16" class="badge-icon" />

              <span>{{ $t('shop.plan.stock.plenty') }}</span>

            </div>

            <div class="card-badge glassmorphism stock-warning" v-else-if="plan.capacity_limit > 0 && plan.capacity_limit < SHOP_CONFIG.lowStockThreshold">

              <IconBox :size="16" class="badge-icon" />

              <span>{{ $t('shop.plan.stock.warning') }}</span>

            </div>

            <div class="card-badge glassmorphism stock-danger" v-if="plan.capacity_limit === 0">

              <IconBox :size="16" class="badge-icon" />

              <span>{{ $t('shop.plan.stock.sold_out') }}</span>

            </div>

          </div>

          <div class="card-body">

            <!-- 价格区域 - 修改为显示支持的所有周期 -->

            <div class="plan-price">

              <div v-if="currencySymbol" class="price-row">
                <div class="price-display">
                  <span class="currency">{{ currencySymbol }}</span>
                  <span class="amount">{{ getPlanMainPrice(plan) }}</span>
                  <span class="period">{{ $t(`shop.plan.periods.${getPriceTypeKey(getDisplayPriceType(plan))}`) }}</span>
                </div>

              </div>
              <div v-else-if="currencyLoading" class="skeleton-price" role="status">{{ $t('common.loading') }}</div>

              <!-- 支持的周期标签 - 改进显示效果 -->

              <div class="supported-periods" v-if="!SHOP_CONFIG.hidePeriodTabs && (plan.onetime_price != null || getAvailablePeriods(plan).length > 1)">
                <div class="period-labels">
                  <button
                    v-for="type in getAvailablePeriods(plan)"
                    :key="type"
                    type="button"
                    class="period-tag"
                    :class="{ active: getDisplayPriceType(plan) === type }"
                    :aria-pressed="getDisplayPriceType(plan) === type"
                    @click="selectPlanPriceType(plan.id, type)"
                  >
                    <IconCheck class="tag-icon check" />
                    {{ $t(`shop.plan.price_options.${getPriceTypeKey(type)}`) }}
                  </button>
                </div>
              </div>
            </div>

            <!-- 周期折扣计算 -->

            <div class="discount-calculation" v-if="currencySymbol && SHOP_CONFIG.enableDiscountCalculation && plan.discount.showDiscount">

              <div v-if="currentLanguage === 'zh-CN' && plan.discount.twoMonthsFree" class="discount-info">🎁 年付享 2 个月免费</div>
              <i18n-t v-else keypath="shop.plan.discount.summary" tag="div" class="discount-info">
                <template #period><span class="period-name">{{ plan.discount.periodName }}</span></template>
                <template #percent><span class="discount-value">{{ plan.discount.discountPercentage }}%</span></template>
                <template #amount><span class="saving-amount">{{ currencySymbol }}{{ plan.discount.savingsAmount }}</span></template>
              </i18n-t>

            </div>

            

            <!-- 套餐特性 -->

            <div class="plan-features">

              <!-- JSON格式内容 -->

              <template v-if="plan.features">

                <div 

                  class="feature-item" 

                  v-for="(feature, index) in plan.features"

                  :key="index"

                >

                  <IconCheck v-if="feature.support" class="feature-icon enabled" />

                  <IconX v-else class="feature-icon disabled" />

                  <span :class="{ 'disabled-text': !feature.support }">{{ feature.feature }}</span>

                </div>

              </template>

              

              <!-- HTML格式内容 -->

              <div v-else class="html-content" v-html="plan.content"></div>

            </div>

            

            <div class="plan-actions">
              <button type="button" class="plan-nodes-btn" @click="$router.push({ name: 'NodeList', query: { plan: plan.id } })">
                <IconServer :size="15" />{{ $t('shop.viewNodes') }}
              </button>
              <button type="button"
                class="btn-purchase glassmorphism"
                :class="{ 'btn-disabled': plan.capacity_limit === 0 }"
                @click="purchasePlan(plan)"
                :disabled="refreshing || refreshFailed || !currencySymbol || plan.capacity_limit === 0"
                >
                <IconShoppingCart class="btn-icon" />
                <span class="btn-text">{{ plan.capacity_limit === 0 ? $t('shop.plan.sold_out_btn') : $t('shop.plan.purchase') }}</span>
              </button>
            </div>

          </div>

        </div>

      </div>

    </div>

  </div>



  <!-- 弹窗组件 -->

  <ShopPopup

    :show-popup="showPopup"

    :title="popupConfig.title"

    :content="popupConfig.content"

    :cooldown-hours="popupConfig.cooldownHours"

    :close-wait-seconds="popupConfig.closeWaitSeconds"

    @close="handlePopupClose"

  />

</template>



<script>
import { guestSnapshot } from '@/api/client/guestCache';

import { ref, reactive, onMounted, onActivated, computed, watch, nextTick } from 'vue';

import { useI18n } from 'vue-i18n';

import { useToast } from '@/composables/useToast';

import { fetchPlans } from '@/api/shop';

import { SHOP_CONFIG } from '@/utils/baseConfig';

import ShopPopup from '@/components/shop/ShopPopup.vue';

import {

  IconServer, IconRocket,

  IconBolt,

  IconDeviceTv,

  IconDevices,

  IconCheck,

  IconX,

  IconShoppingCart,

  IconBox,

  IconInfoCircle,

  IconCircle,

  IconCircleCheck

} from '@tabler/icons-vue';

import { useRouter } from 'vue-router';



export default {

  name: 'ShopView',

  components: {

    IconServer, IconRocket,

    IconBolt,

    IconDeviceTv,

    IconDevices,

    IconCheck,

    IconX,

    IconShoppingCart,

    IconBox,

    IconInfoCircle,

    IconCircle,

    IconCircleCheck,

    ShopPopup

  },

  setup() {

    const { t, locale } = useI18n();

    const { showToast } = useToast();

    const router = useRouter();

    

    const loading = reactive({

      plans: true

    });

    

    const plans = ref([]);
    const currencySymbol = computed(() => plans.value[0]?.currency_symbol || '');
    const currencyLoading = computed(() => loading.plans);
    const refreshFailed = ref(false);

    

    const selectedPriceType = reactive({});

    

    const paymentMethods = ref([]);

    

    const selectedFilter = ref('recurring');

    

    const filterToggle = ref(null);

    

    const filters = [

      { label: '周期性', value: 'recurring' },

      { label: '一次性', value: 'onetime' }

    ];

    

    const showPopup = ref(false);

    const popupConfig = reactive({

      title: '',

      content: '',

      cooldownHours: 2,

      closeWaitSeconds: 0

    });

    

    const handlePopupClose = () => {

      showPopup.value = false;

    };

    

    const initPopup = () => {

      if (SHOP_CONFIG.popup && SHOP_CONFIG.popup.enabled) {

        popupConfig.title = SHOP_CONFIG.popup.title || '';

        popupConfig.content = SHOP_CONFIG.popup.content || '';

        popupConfig.cooldownHours = SHOP_CONFIG.popup.cooldownHours || 24;

        popupConfig.closeWaitSeconds = SHOP_CONFIG.popup.closeWaitSeconds || 0;

        

        if (popupConfig.cooldownHours === 0) {

          showPopup.value = true;

          return;

        }

        

        const closeTime = localStorage.getItem('shop_popup_close_time');

        if (!closeTime) {

          showPopup.value = true;

        } else {

          const now = new Date().getTime();

          const elapsed = now - parseInt(closeTime);

          const cooldownMs = popupConfig.cooldownHours * 60 * 60 * 1000;

          

          if (elapsed >= cooldownMs) {

            showPopup.value = true;

          }

        }

      }

    };

    

    const currentLanguage = computed(() => locale.value);

    

    const setFilter = (filter) => {

      selectedFilter.value = filter;

    };

    

    const getPlanMainPriceType = (plan) => {

      const priceTypes = SHOP_CONFIG.periodOrder || ['three_year_price', 'two_year_price', 'year_price', 'half_year_price', 'quarter_price', 'month_price', 'onetime_price'];

      

      const recurringTypes = priceTypes.filter(type => type !== 'onetime_price');

      const defaultRecurring = recurringTypes.find(type => plan[type] !== null);

      

      if (defaultRecurring) {

        return defaultRecurring;

      }

      

      if (plan.onetime_price !== null) {

        return 'onetime_price';

      }

      

      return priceTypes.find(type => plan[type] !== null) || priceTypes[0];

    };

    

    const getPlanMainPrice = (plan) => {

      const priceType = getDisplayPriceType(plan);

      if (!priceType || plan[priceType] === null || plan[priceType] === undefined) {

        return '--';

      }

      return (plan[priceType] / 100).toFixed(2);

    };

    

    watch(() => selectedFilter.value, () => {

      console.log('筛选条件变化为:', selectedFilter.value);

    });

    

    watch(() => currentLanguage.value, () => {

      console.log('语言变化为:', currentLanguage.value);

    });

    

    const fetchPlanData = async () => {

      const snapshot = guestSnapshot('plans');
      if (!plans.value.length && Array.isArray(snapshot.value)) plans.value = snapshot.value;
      loading.plans = plans.value.length === 0;

      try {

        const response = await fetchPlans({ skipGuestCache: refreshFailed.value });

        if (!Array.isArray(response.data) || response.data.some(p => !p?.id || !p.currency_symbol)) throw new Error('Invalid plan data');
        refreshFailed.value = false;
        snapshot.save(response.data);
        plans.value = response.data;



        Object.keys(selectedPriceType).forEach(key => {

          const plan = plans.value.find(plan => String(plan.id) === key);
          if (!plan || plan[selectedPriceType[key]] == null) delete selectedPriceType[key];

        });





        if (SHOP_CONFIG.autoSelectMaxPeriod) {

          nextTick(() => {

            plans.value.forEach(plan => {
              if (selectedPriceType[plan.id]) return;

              const priceTypes = SHOP_CONFIG.periodOrder || ['three_year_price', 'two_year_price', 'year_price', 'half_year_price', 'quarter_price', 'month_price', 'onetime_price'];



              const recurringTypes = priceTypes.filter(type => type !== 'onetime_price');

              const defaultRecurring = recurringTypes.find(type => plan[type] != null);



              if (defaultRecurring) {

                selectedPriceType[plan.id] = defaultRecurring;

              } else if (plan.onetime_price != null) {

                selectedPriceType[plan.id] = 'onetime_price';

              } else {

                selectedPriceType[plan.id] = priceTypes.find(type => plan[type] != null) || priceTypes[0];

              }

            });

          });
        }
      } catch {
        refreshFailed.value = true;

      } finally {

        loading.plans = false;

      }

    };

    


    

    const periodTypes = [
      'month_price', 'quarter_price', 'half_year_price', 'year_price',
      'two_year_price', 'three_year_price', 'onetime_price'
    ];
    const getAvailablePeriods = plan => periodTypes.filter(type => plan[type] != null);

    const getPriceTypeKey = (type) => {

      const keyMap = {

        month_price: 'month',

        quarter_price: 'quarter',

        half_year_price: 'half_year',

        year_price: 'year',

        two_year_price: 'two_year',

        three_year_price: 'three_year',

        onetime_price: 'onetime'

      };

      return keyMap[type] || '';

    };

    

    const getPriceTypeName = (type) => {

      const nameMap = {

        month_price: '月付',

        quarter_price: '季付',

        half_year_price: '半年付',

        year_price: '年付',

        two_year_price: '两年付',

        three_year_price: '三年付',

        onetime_price: '一次性'

      };

      return nameMap[type] || '';

    };

    

    const getPeriodText = (type) => {

      const textMap = {

        month_price: '/ 月',

        quarter_price: '/ 季',

        half_year_price: '/ 半年',

        year_price: '/ 年',

        two_year_price: '/ 两年',

        three_year_price: '/ 三年',

        onetime_price: ''

      };

      return textMap[type] || '';

    };

    

    const selectPriceType = (planId, type) => {

      selectedPriceType[planId] = type;

    };

    

    const getSelectedPrice = (plan) => {

      const type = selectedPriceType[plan.id];

      if (plan[type] === null) return '--';

      return (plan[type] / 100).toFixed(2);

    };

    

    const parseFeatures = content => {
      try {
        const items = JSON.parse(content);
        return Array.isArray(items) && Object.hasOwn(items[0] ?? {}, 'feature') ? items : null;
      } catch {
        return null;
      }
    };

    const purchasePlan = (plan) => {
      if (refreshing.value || refreshFailed.value || !currencySymbol.value) return;

      if (plan.capacity_limit === 0) {

        showToast(t('shop.plan.stock.sold_out'), 'error');

        return;

      }

      

      const priceType = getDisplayPriceType(plan);

      

      

      router.push({

        path: 'order-confirm',

        query: { 

          id: plan.id,

          period: priceType

        }

      });

    };

    

    const filteredPlans = computed(() => {
      const matches = selectedFilter.value === 'onetime'
        ? plan => plan.onetime_price !== null : hasRecurringPrice;
      return plans.value.filter(matches).map(plan => ({
        ...plan,
        features: parseFeatures(plan.content),
        discount: SHOP_CONFIG.enableDiscountCalculation ? calculateDiscount(plan) : null
      }));
    });

    const hasRecurringPrice = (plan) => {

      const recurringTypes = ['month_price', 'quarter_price', 'half_year_price', 'year_price', 'two_year_price', 'three_year_price'];

      return recurringTypes.some(type => plan[type] !== null);

    };

    

    const selectPlanPriceType = (planId, type) => {

      const plan = plans.value.find(p => p.id === planId);

      if (plan && plan[type] !== null) {

        selectedPriceType[planId] = type;

      }

    };

    

    const getDisplayPriceType = (plan) => {

      if (selectedPriceType[plan.id]) {

        return selectedPriceType[plan.id];

      }

      

      if (SHOP_CONFIG.autoSelectMaxPeriod) {

        const priceType = getPlanMainPriceType(plan);

        return priceType;

      }

      

      return getAvailablePeriods(plan)[0] || '';
    };

    

    let lastLoad = 0;
    const refreshing = ref(false);
    const refreshShop = async () => {
      if (refreshing.value) return;
      refreshing.value = true;
      try {
        await fetchPlanData();
        lastLoad = refreshFailed.value ? 0 : Date.now();
      } finally {
        refreshing.value = false;
      }
    };
    onActivated(() => {
      if (Date.now() - lastLoad > 30000) refreshShop();
    });

    onMounted(async () => {

      try {

        await refreshShop();

        

        nextTick(() => {

          if (SHOP_CONFIG.popup && SHOP_CONFIG.popup.enabled && SHOP_CONFIG.popup.cooldownHours === 0) {

            localStorage.removeItem('shop_popup_close_time');

          }

          initPopup();

        });

      } catch (error) {

        console.error('加载数据失败:', error);

        loading.plans = false;

      }

    });

    

    const calculateDiscount = (plan) => {

      if (!plan.month_price) {

        return { showDiscount: false, periodName: '', discountPercentage: 0, savingsAmount: 0 };

      }

      

      const monthlyPrice = plan.month_price / 100; 
      

      const availablePeriods = [

        { type: 'three_year_price', price: plan.three_year_price ? plan.three_year_price / 100 : null, months: 36, name: t('shop.plan.price_options.three_year') },

        { type: 'two_year_price', price: plan.two_year_price ? plan.two_year_price / 100 : null, months: 24, name: t('shop.plan.price_options.two_year') },

        { type: 'year_price', price: plan.year_price ? plan.year_price / 100 : null, months: 12, name: t('shop.plan.price_options.year') },

        { type: 'half_year_price', price: plan.half_year_price ? plan.half_year_price / 100 : null, months: 6, name: t('shop.plan.price_options.half_year') },

        { type: 'quarter_price', price: plan.quarter_price ? plan.quarter_price / 100 : null, months: 3, name: t('shop.plan.price_options.quarter') }

      ].filter(period => period.price !== null);

      

      if (availablePeriods.length === 0) {

        return { showDiscount: false, periodName: '', discountPercentage: 0, savingsAmount: 0 };

      }

      

      const selectedPeriod = availablePeriods[0];

      

      const totalMonthlyPrice = monthlyPrice * selectedPeriod.months;

      

      const discountPercentage = ((totalMonthlyPrice - selectedPeriod.price) / totalMonthlyPrice) * 100;

      

      const savingsAmount = (totalMonthlyPrice - selectedPeriod.price).toFixed(2);

      

      return {

        showDiscount: discountPercentage > 1,
        twoMonthsFree: selectedPeriod.months === 12 && plan.year_price === plan.month_price * 10,

        periodName: selectedPeriod.name,

        discountPercentage: discountPercentage.toFixed(0), 
        savingsAmount: savingsAmount

      };

    };

    

    return {
      plans,

      loading,

      currencySymbol,
      currencyLoading,
      refreshShop, refreshFailed, refreshing,

      paymentMethods,

      selectedPriceType,

      selectedFilter,

      filteredPlans,

      getAvailablePeriods,

      getPriceTypeKey,

      getPriceTypeName,

      getPeriodText,

      selectPriceType,

      getSelectedPrice,



      purchasePlan,

      filterToggle,

      filters,

      setFilter,

      getPlanMainPrice,

      getPlanMainPriceType,

      currentLanguage,

      selectPlanPriceType,

      getDisplayPriceType,

      showPopup,

      popupConfig,

      handlePopupClose,

      initPopup,

      SHOP_CONFIG
    };

  }

};

</script>



<style lang="scss" scoped>

.shop-container {

  padding: 20px;

  display: flex;

  justify-content: center;

  

  .shop-inner {

    width: 100%;

    container: shop / inline-size;

  }

  

  .welcome-card {

    margin-bottom: 24px;

  }

  

  .dashboard-card {

    background-color: var(--card-bg-color);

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

      align-items: flex-start;

      margin-bottom: 15px;

      

      .card-title {

        font-size: 18px;

        font-weight: 600;

        margin: 0;

        color: var(--text-color);

        word-wrap: break-word;

        overflow-wrap: break-word;

        hyphens: auto;

        flex: 1;

        padding-right: 10px;

      }

      

      .card-badge {

        display: flex;

        align-items: center;

        padding: 4px 12px;

        border-radius: 20px;

        font-size: 12px;

        font-weight: 500;

        margin-left: 8px;

        white-space: nowrap;

        flex-shrink: 0;

        

        &.glassmorphism {

          backdrop-filter: blur(8px);

          -webkit-backdrop-filter: blur(8px);

          border: 1px solid rgba(255, 255, 255, 0.1);

          will-change: backdrop-filter, background-color, color;

          transition: background-color 0.3s ease, color 0.3s ease, border-color 0.3s ease;

          

          &.stock-plenty {

            background-color: rgba(76, 175, 80, 0.2);

            border-color: rgba(76, 175, 80, 0.1);

            color: #4caf50;

          }

          

          &.stock-warning {

            background-color: rgba(var(--warning-color-rgb), 0.2);

            border-color: rgba(var(--warning-color-rgb), 0.1);

            color: var(--warning-color);

          }

          

          &.stock-danger {

            background-color: rgba(244, 67, 54, 0.2);

            border-color: rgba(244, 67, 54, 0.1);

            color: #f44336;

          }

        }

        

        .badge-icon {

          margin-right: 4px;

        }

      }

    }

  }

  

  

  .plans-wrapper .plan-card.content-skeleton {
    .card-title, .discount-info { display: flex; align-items: center; height: 1lh; }
    .card-title .content-skeleton-block { width: min(100%, 6em); height: 1em; }
    .card-badge { width: 7.8em; height: calc(1.5em + 10px); }
    .price-placeholder {
      display: flex; align-items: center; gap: 6px;
      .amount { width: 2.5em; height: 1lh; scale: 1 .66; }
      .period { width: 2.6em; height: 1em; margin-top: 1em; }
    }
    .discount-info { justify-content: center; }
    .discount-info .content-skeleton-block { width: 10em; height: 1em; }
    .feature-item {
      .feature-icon { scale: .72; }
      &:nth-child(7) span { container-type: inline-size; }
      i { display: block; width: min(100%, 12em); height: 1em; margin-block: .25em; }
      &:nth-child(odd) i { width: min(100%, 10em); }
      &:nth-child(7) i { width: min(100%, 20em); }
      @container (width < 20.6em) {
        &:nth-child(7) i { height: 2.5em; }
      }
    }
    .skeleton-button { border-radius: 8px; }
    @media (max-width: 768px) {
      .skeleton-button { border-radius: 11px; }
      .card-badge { width: 7em; height: calc(1.5em + 8px); }
    }
  }

  @keyframes pulse {

    0% { opacity: 0.6; }

    50% { opacity: 0.3; }

    100% { opacity: 0.6; }

  }

  

  .stats-grid {

    display: grid;

    grid-template-columns: repeat(4, 1fr);

    gap: 20px;

    margin-bottom: 24px;

    

    @media (max-width: 1200px) {

      grid-template-columns: repeat(2, 1fr);

    }

    

    @media (max-width: 768px) {

      grid-template-columns: 1fr;

    }

    

    .stats-card {

      background-color: var(--card-bg-color);

      border-radius: 12px;

      box-shadow: 0 2px 10px rgba(0, 0, 0, 0.05);

      padding: 20px;

      display: flex;

      align-items: center;

      border: 1px solid var(--border-color);

      transition: all 0.3s ease;

      

      &:hover {

        border-color: rgba(var(--theme-color-rgb), 0.3);

        box-shadow: 0 4px 15px rgba(0, 0, 0, 0.08);

      }

      

      .stats-icon {

        display: flex;

        align-items: center;

        justify-content: center;

        width: 60px;

        height: 60px;

        background-color: rgba(var(--theme-color-rgb), 0.1);

        border-radius: 12px;

        margin-right: 15px;

        color: var(--theme-color);

      }

      

      .stats-info {

        flex: 1;

        

        .stats-value {

          font-size: 18px;

          font-weight: 600;

          color: var(--text-color);

          margin-bottom: 5px;

        }

        

        .stats-label {

          font-size: 14px;

          color: var(--secondary-text-color);

        }

      }

    }

  }

  

  .plans-wrapper {

    display: grid;

    // Each plan needs 320px for the price and billing options.
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 320px), 1fr));
    gap: clamp(14px, 2.4cqi, 24px);
    margin-bottom: 24px;

    .dashboard-card {

      border-radius: 16px;

      overflow: hidden;

    }

    

    .plan-card {

      border-radius: 16px;
      padding: clamp(18px, 3cqi, 24px);
      position: relative;

      display: flex;

      flex-direction: column;

      height: auto;

      


      

      .card-header {

        display: flex;

        justify-content: space-between;

        align-items: flex-start;

        margin-bottom: 15px;

        

        .card-title {

          font-size: 18px;

          font-weight: 600;

          margin: 0;

          color: var(--text-color);

          word-wrap: break-word;

          overflow-wrap: break-word;

          hyphens: auto;

          flex: 1;

          padding-right: 10px;

        }

        

        .card-badge {

          display: flex;

          align-items: center;

          padding: 4px 12px;

          border-radius: 20px;

          font-size: 12px;

          font-weight: 500;

          margin-left: 8px;

          white-space: nowrap;

          flex-shrink: 0;

          

          &.glassmorphism {

            backdrop-filter: blur(8px);

            -webkit-backdrop-filter: blur(8px);

            border: 1px solid rgba(255, 255, 255, 0.1);

            will-change: backdrop-filter, background-color, color;

            transition: background-color 0.3s ease, color 0.3s ease, border-color 0.3s ease;

            

            &.stock-plenty {

              background-color: rgba(76, 175, 80, 0.2);

              border-color: rgba(76, 175, 80, 0.1);

              color: #4caf50;

            }

            

            &.stock-warning {

              background-color: rgba(var(--warning-color-rgb), 0.2);

              border-color: rgba(var(--warning-color-rgb), 0.1);

              color: var(--warning-color);

            }

            

            &.stock-danger {

              background-color: rgba(244, 67, 54, 0.2);

              border-color: rgba(244, 67, 54, 0.1);

              color: #f44336;

            }

          }

          

          .badge-icon {

            margin-right: 4px;

          }

        }

      }

      

      .card-body {

        position: relative;

        flex: 1;

        display: flex;

        flex-direction: column;

      }

    }

    

    .plan-price {

      margin: 0 0 14px;
      font-variant-numeric: tabular-nums;

      padding: 0 4px;

      

      .price-row {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: center;
        gap: 6px 14px; margin-bottom: 12px;
      }
      .price-display, .price-placeholder {
        text-align: center;

        

        .currency {

          font-size: 32px;

          font-weight: 700;

          color: var(--text-color);

        }

        

        .amount {

          font-size: 42px;

          font-weight: 700;

          color: var(--text-color);

        }

        

        .period {

          font-size: 16px;

          color: var(--secondary-text-color);

        }

      }

      

      .supported-periods {
        margin-top: 10px;
        .period-labels {
          display: flex;
          justify-content: center;
          flex-wrap: wrap;
          gap: 6px;
          .period-tag {
            min-width: 76px;
            min-height: 34px;
            border-radius: 9px;
          }
          button.period-tag {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 4px;
            padding: 4px 12px;
            font: inherit;
            font-size: 13px;
            font-weight: 500;
            background: transparent;
            color: var(--secondary-text-color);
            cursor: pointer;

            .tag-icon { width: 14px; height: 14px; }
            &:not(.active) .tag-icon { display: none; }
            &:hover { background: rgba(var(--theme-color-rgb), .06); }
            &:focus-visible { outline: 2px solid var(--theme-color); outline-offset: 2px; }
          }
        }
      }
    }

    .discount-calculation {

      margin: 0 0 16px;

      padding: 8px 12px;

      background-color: rgba(var(--theme-color-rgb), 0.05);

      border-radius: 8px;

      

      .discount-info {

        font-size: 14px;

        text-align: center;

        color: var(--text-color);

        

        .period-name {

          font-weight: 700;

          color: var(--theme-color);

        }

        

        .discount-value {

          font-weight: 700;

          color: var(--theme-color);

        }

        

        .saving-amount {

          font-weight: 700;

          color: var(--theme-color);

        }

      }

    }

    

    .plan-features {
      @media (min-width: 769px) { flex-grow: 1; }
      margin: 0 0 6px;

      padding: 0 4px;

      

      .feature-item {

        display: flex;

        align-items: flex-start; // 改为 flex-start 以便长文本时对齐更好

        margin-bottom: 12px;

        

        .feature-icon {

          width: 20px;

          height: 20px;

          min-width: 20px; // 添加最小宽度防止收缩

          min-height: 20px; // 添加最小高度防止收缩

          margin-right: 8px;

          flex-shrink: 0; // 防止图标被压缩

          margin-top: 1px; // 微调垂直对齐

          

          &.enabled {

            color: var(--theme-color);

          }

          &.disabled {

            color: #ccc;

          }

        }

        

        span {

          font-size: 14px;

          color: var(--text-color);

          line-height: 1.5; // 添加行高改善可读性

          word-wrap: break-word; // 允许长单词换行

          overflow-wrap: break-word; // 更好的换行支持

          flex: 1; // 占据剩余空间

          

          &.disabled-text {

            color: #999;

          }

        }

      }

      

      .html-content {

        font-size: 14px;

        line-height: 1.6;

        color: var(--text-color);

      }

    }

  }

  

  

  .btn-purchase {

    position: relative;

    bottom: auto;

    left: auto;

    height: 40px;

    width: auto;

    min-width: 0;

    display: flex;

    align-items: center;

    justify-content: center;

    gap: 8px;

    color: white;

    border: none;

    border-radius: 8px;

    font-size: 14px;

    font-weight: 500;

    cursor: pointer;

    transition: all 0.3s ease;

    padding: 0 16px;

    margin-top: 0;

    

    &.glassmorphism {

      background-color: rgba(var(--theme-color-rgb), 0.85);

      backdrop-filter: blur(8px);

      -webkit-backdrop-filter: blur(8px);

      border: 1px solid rgba(var(--theme-color-rgb), 0.3);

      box-shadow: 0 8px 20px rgba(var(--theme-color-rgb), 0.25);

    }

    

    &:hover {

      transform: translateY(-2px);

      box-shadow: 0 10px 25px rgba(var(--theme-color-rgb), 0.35);

      background-color: rgba(var(--theme-color-rgb), 0.95);

    }

    

    &.btn-disabled {

      background-color: rgba(150, 150, 150, 0.5);

      backdrop-filter: blur(8px);

      -webkit-backdrop-filter: blur(8px);

      cursor: not-allowed;

      box-shadow: none;

      border: 1px solid rgba(150, 150, 150, 0.3);

      

      &:hover {

        transform: none;

        box-shadow: none;

      }

    }

    

    .btn-icon {

      width: 18px;

      height: 18px;

    }

  }

  

  

  .dark-theme {

    .card-badge.glassmorphism {

      &.stock-plenty {

        background-color: rgba(76, 175, 80, 0.1);

      }

      

      &.stock-warning {

        background-color: rgba(var(--warning-color-rgb), 0.1);

      }

      

      &.stock-danger {

        background-color: rgba(244, 67, 54, 0.1);

      }

    }

  }

  

  

  .filter-toggle-container {

    margin-bottom: 18px;

    display: flex;

    justify-content: center;

    

    .filter-toggle-wrapper {

      background: rgba(var(--card-background-rgb, 255, 255, 255), 0.7);

      backdrop-filter: blur(12px);

      -webkit-backdrop-filter: blur(12px);

      border-radius: 18px;

      box-shadow: 0 4px 15px rgba(0, 0, 0, 0.1);

      padding: 8px 20px;

      border: 1px solid var(--border-color, rgba(0, 0, 0, 0.1));

      display: flex;

      flex-wrap: wrap;

      justify-content: center;

      gap: 15px;

      max-width: 600px;

      will-change: backdrop-filter, background-color;

      transition: background-color 0.3s ease;

      

      .filter-option {

        display: flex;

        align-items: center;

        cursor: pointer;

        transition: all 0.3s ease;

        padding: 6px 10px;

        border-radius: 12px;

        

        &:hover {

          background-color: rgba(var(--theme-color-rgb), 0.05);

        }

        

        &.active {

          background-color: rgba(var(--theme-color-rgb), 0.08);

          .option-icon {

            color: var(--theme-color);

          }

          .option-text {

            color: var(--text-color);

            font-weight: 600;

          }

        }

        

        .option-icon {

          margin-right: 6px;

          display: flex;

          align-items: center;

          color: var(--secondary-text-color);

          transition: color 0.3s ease;

          

          svg {

            width: 18px;

            height: 18px;

          }

        }

        

        .option-text {

          font-size: 14px;

          color: var(--secondary-text-color);

          transition: color 0.3s ease;

        }



      }

    }

  }

  

  

  .no-plans-message {

    grid-column: 1 / -1;

    background-color: var(--card-bg-color);

    border-radius: 12px;

    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.05);

    padding: 40px 20px;

    margin-bottom: 24px;

    border: 1px solid var(--border-color);

    text-align: center;

    

    .info-icon {

      color: var(--theme-color);

      opacity: 0.7;

      margin-bottom: 16px;

    }

    

    h3 {

      font-size: 18px;

      font-weight: 600;

      margin: 0 0 10px;

      color: var(--text-color);

    }

    

    p {

      color: var(--secondary-text-color);

      margin-bottom: 24px;

    }

    

    .btn-reset-filter {

      padding: 8px 20px;

      background-color: var(--theme-color);

      color: white;

      border: none;

      border-radius: 8px;

      font-size: 14px;

      font-weight: 500;

      cursor: pointer;

      transition: all 0.3s ease;

      

      &:hover {

        background-color: var(--primary-color-hover);

        transform: translateY(-2px);

      }

    }

  }

  

  

  .animate-card {

    position: relative;

    overflow: hidden;

    

    &::after {

      content: "";

      position: absolute;

      top: 0;

      left: -100%;

      width: 50%;

      height: 100%;

      background: linear-gradient(

        to right,

        rgba(255, 255, 255, 0) 0%,

        rgba(255, 255, 255, 0.2) 50%,

        rgba(255, 255, 255, 0) 100%

      );

      animation: shimmer 3s infinite;

      transform: skewX(-25deg);

    }

  }

  

  @keyframes shimmer {

    0% {

      left: -100%;

    }

    100% {

      left: 200%;

    }

  }

}





@media (max-width: 768px) {

  .shop-container {

    padding: 15px;

    padding-bottom: 80px;

    

    .stats-grid {

      grid-template-columns: 1fr;

    }

    



  }

  

  .shop-container .filter-toggle-container {

    .filter-toggle-wrapper {

      width: 100%;

      max-width: 100%;

      padding: 10px;

      flex-direction: row;

      justify-content: space-around;

      gap: 5px;

      border-radius: 14px;

      

      .filter-option {

        padding: 8px 10px;

        flex: 1;

        justify-content: center;

        min-width: 80px;

        

        .option-icon {

          margin-right: 4px;

          

          svg {

            width: 16px;

            height: 16px;

          }

        }

        

        .option-text {

          font-size: 12px;

          white-space: nowrap;

        }

      }

    }

  }

}



@media (max-width: 480px) {

  .shop-container .filter-toggle-container {

    .filter-toggle-wrapper {

      padding: 8px;

      

      .filter-option {

        padding: 6px 8px;

        min-width: auto;

        

        .option-icon {

          margin-right: 3px;

        }

      }

    }

  }

}

.btn-purchase,
.btn-purchase.glassmorphism {
  background-color: var(--theme-color);
  border: 1px solid var(--theme-color);
  color: #fff;
  box-shadow: none;
  backdrop-filter: none;
  -webkit-backdrop-filter: none;
  transform: none;
}

.btn-purchase .btn-text,
.btn-purchase .btn-icon {
  color: #fff;
  opacity: 1;
}

.btn-purchase:hover,
.btn-purchase.glassmorphism:hover {
  background-color: var(--theme-color);
  box-shadow: none;
  transform: none;
}

.btn-purchase.btn-disabled,
.btn-purchase.btn-disabled:hover {
  background-color: var(--disabled-bg-color, #e5e7eb);
  border-color: var(--card-border-color, var(--border-color));
  color: var(--secondary-text-color);
  box-shadow: none;
  transform: none;
}

.btn-purchase.btn-disabled .btn-text,
.btn-purchase.btn-disabled .btn-icon {
  color: var(--secondary-text-color);
}

@media (max-width: 768px) {
  .shop-container {
    padding: 0;
    .filter-toggle-container { margin-bottom: 12px; }
    .filter-toggle-container .filter-toggle-wrapper { padding: 4px; }
    .plans-wrapper {
      gap: 20px;
      &.one-time .plan-card {
        min-height: auto;
        .card-body { justify-content: flex-start; }
        .plan-price { margin-bottom: 20px; }
        .plan-price:not(:has(.period-tag:nth-child(2))) :is(.period, .supported-periods) { display: none; }
        .plan-features:has(> .feature-item) { width: min(100%, 19em); padding: 0; }
        .plan-features .feature-item span { text-wrap: wrap; word-break: keep-all; }
        .plan-features .feature-item + .feature-item { margin-top: 10px; }
        .plan-actions { margin-top: 22px; }
      }
      .plan-card {
        @container shop (width < 664px) {
          // Keep the single-plan view between the header and bottom navigation.
          min-height: calc(100dvh - clamp(198px, 20vw + 112px, 222px) - env(safe-area-inset-bottom, 0px));
        }
        padding: clamp(16px, 2.7dvh, 24px);
        .card-body { justify-content: space-between; }
        .plan-actions { margin-top: 14px; }
        .plan-actions > * {
          width: 100%;
          height: 44px;
          border-radius: 11px;
        }
        .card-header {
          margin-bottom: 12px;
          .card-title { font-size: 16px; }
          .card-badge { padding: 3px 8px; }
        }
        .plan-price {
          margin: 0 0 12px;
          .price-row { margin-bottom: 0; gap: 5px 10px; }
          .price-display, .price-placeholder {
            margin-bottom: 0;
            line-height: 1.25;
            .currency { font-size: 28px; }
            .amount { font-size: 34px; }
            .period { font-size: 14px; }
          }
          .supported-periods { margin-top: 8px; }
        }
        .discount-calculation { margin: 0 0 12px; padding: 6px 8px; }
        .discount-info { font-size: 13px; }
        .plan-features {
          width: fit-content;
          max-width: 100%;
          margin-inline: auto;
          margin-block: 0;
          text-align: left;
          overflow-wrap: anywhere;
          // Keep the checkmarks aligned across plans, even when a feature wraps.
          &:has(> .feature-item) { width: min(100%, 16em); box-sizing: border-box; font-size: 14px; }
          .feature-item span { min-width: 0; overflow-wrap: anywhere; text-wrap: balance; }
          .feature-item { margin-bottom: 0; }
          .feature-item + .feature-item { margin-top: clamp(7px, 4dvh - 17px, 15px); }
        }
      }
    }
  }
}

.plan-actions {
  display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px;
  margin-top: 12px;
  > button, > .skeleton-button {
    min-width: 0; margin-top: 0; height: 40px; padding-inline: 6px; justify-content: center;
  }
}
.plan-nodes-btn {
  display: inline-flex; align-items: center; gap: 5px;
  background: rgba(var(--theme-color-rgb), .075); color: var(--accent-ink, var(--theme-color));
  border: 1px solid rgba(var(--theme-color-rgb), .14); border-radius: 8px;
  font-size: 13px; font-weight: 500; white-space: nowrap; cursor: pointer;
  transition: background-color var(--motion-fast) ease;
  &:hover { background: rgba(var(--theme-color-rgb), .14); }
}
</style> 

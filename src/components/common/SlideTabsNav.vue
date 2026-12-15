<template>

  <nav id="side-navigation" class="side-nav" :inert="!sideOpen" :aria-label="$t('menu.sidebar')">
    <div class="side-links">
      <section v-for="group in sideGroups" :key="group.title">
        <h2 v-if="group.title">{{ $t(group.title) }}</h2>
        <router-link v-for="item in group.items" :key="item.name" :to="item.path" class="side-link">
          <component :is="getIcon(item.icon)" :size="18" />
          {{ $t('menu.' + item.i18nKey) }}
        </router-link>
      </section>
    </div>
  </nav>
  <div class="slide-tabs-container">

    <div class="slide-tabs-wrapper">

      <div class="slide-tabs-nav" ref="tabsNav">

        <template v-for="item in navItems" :key="item.name">

          <router-link 

            :to="item.path"

            class="nav-item"

            :class="{ active: activeName === item.name }"

            @click="previewTab($event, item)"

          >

            <div class="nav-icon">

              <component :is="getIcon(item.icon)" />

            </div>

            <span class="nav-text">{{ $t(`menu.${item.i18nKey}`) }}</span>

            <span v-if="item.name === 'Invite' && showInviteBadge" class="badge-dot">{{ $t('menu.commission') }}</span>

            <span v-if="item.name === 'Shop' && showShopBadge" class="badge-dot">{{ $t('menu.hotSale') }}</span>

          </router-link>

        </template>

        <div class="indicator-container">

          <div class="slider-indicator" :style="sliderStyle"></div>

        </div>

      </div>

    </div>

  </div>

</template>



<script>

import { ref, onMounted, watch, onBeforeUnmount, computed } from 'vue';
import { useMediaQuery } from '@vueuse/core';

import { useRoute } from 'vue-router';

import { INVITE_CONFIG, SHOP_CONFIG, NAVIGATION_CONFIG, TRAFFICLOG_CONFIG, isXiaoV2board } from '@/utils/baseConfig';

import IconDashboard from '@/components/icons/IconDashboard.vue';

import IconShop from '@/components/icons/IconShop.vue';

import IconInvite from '@/components/icons/IconInvite.vue';

import IconFileText from '@/components/icons/IconFileText.vue';

import IconWallet from '@/components/icons/IconWallet.vue';

import IconUser from '@/components/icons/IconUser.vue';

import IconMore from '@/components/icons/IconMore.vue';

import {

  IconServer,     

  IconChartBar,

  IconHeadset   

} from '@tabler/icons-vue';  



export default {

  name: 'SlideTabsNav',
  props: { sideOpen: Boolean },

  setup() {

    const route = useRoute();

    const tabsNav = ref(null);
    const isSmallScreen = useMediaQuery('(max-width: 904px)');

    const showInviteBadge = computed(() => {

      return INVITE_CONFIG && INVITE_CONFIG.showCommissionBadge === true;

    });

    

    const showShopBadge = computed(() => {

      return SHOP_CONFIG && SHOP_CONFIG.showHotSaleBadge === true;

    });



    const items = computed(() => ({

          docs: { title: 'Docs', path: '/docs', name: 'Docs', icon: 'IconFileText', i18nKey: 'docs' },

          invite: { title: 'Invite', path: '/invite', name: 'Invite', icon: 'IconInvite', i18nKey: 'invite' },

          tickets: {

            title: 'Tickets',

            path: isSmallScreen.value ? '/mobile/tickets' : '/tickets',

            name: 'Tickets',

            icon: 'IconHeadset',

            i18nKey: 'tickets'
          },

          nodes: { title: 'Nodes', path: '/nodes', name: 'Nodes', icon: 'IconServer', i18nKey: 'nodes' },

          orders: { title: 'Orders', path: '/orders', name: 'Orders', icon: 'IconShop', i18nKey: 'orders' },

          traffic: { title: 'Traffic', path: '/trafficlog', name: 'TrafficLog', icon: 'IconChartBar', i18nKey: 'traffic' },

          wallet: { title: 'Wallet', path: '/wallet/deposit', name: 'Deposit', icon: 'IconWallet', i18nKey: 'wallet' },

          profile: { title: 'Profile', path: '/profile', name: 'Profile', icon: 'IconUser', i18nKey: 'profile' }

    }));
    const navItems = computed(() => {

        // 基础导航项
        const baseNavItems = [

            { title: 'Dashboard', path: '/dashboard', name: 'Dashboard', icon: 'IconDashboard', i18nKey: 'dashboard' },

            { title: 'Shop', path: '/shop', name: 'Shop', icon: 'IconShop', i18nKey: 'shop' },

        ];

        // 获取第三、第四个导航项配置
        const thirdNavItem = NAVIGATION_CONFIG?.thirdNavItem || 'invite';
        const fourthNavItem = NAVIGATION_CONFIG?.fourthNavItem || '';

        // 导航项配置映射（可复用）
        const navMap = items.value;

        // 添加配置的第三个导航项（有效值才插入）
        const third = navMap[thirdNavItem];
        if (third) {
          baseNavItems.push(third);
        }

        // 可选：添加第四个导航项（非空、有效且不与第三重复时插入）
        const fourth = fourthNavItem && navMap[fourthNavItem] ? navMap[fourthNavItem] : null;
        if (fourth && fourth.i18nKey !== (third?.i18nKey)) {
          baseNavItems.push(fourth);
        }

        // 添加更多选项
        baseNavItems.push({ title: 'More', path: '/more', name: 'More', icon: 'IconMore', i18nKey: 'more' });

        return baseNavItems;
    });

    const sideGroups = computed(() => {
      const nav = items.value;
      return [
        { title: '', items: navItems.value.slice(0, 2) },
        { title: 'more.account', items: [nav.profile, nav.invite] },
        { title: 'more.services', items: [nav.nodes, nav.orders, TRAFFICLOG_CONFIG.enableTrafficLog && nav.traffic, isXiaoV2board() && nav.wallet].filter(Boolean) },
        { title: 'more.support', items: [nav.tickets, nav.docs] }
      ];
    });

    const getIcon = (iconName) => {

      switch(iconName) {

        case 'IconDashboard': return IconDashboard;

        case 'IconShop': return IconShop;

        case 'IconInvite': return IconInvite;

        case 'IconMore': return IconMore;

        case 'IconFileText': return IconFileText;

        case 'IconHeadset': return IconHeadset;

        case 'IconServer': return IconServer;

        case 'IconChartBar': return IconChartBar;

        case 'IconWallet': return IconWallet;

        case 'IconUser': return IconUser;

        default: return null;

      }

    };

    

    const activeName = computed(() => {
      const name = route.meta.activeNav || route.name;
      return navItems.value.some(item => item.name === name) ? name : 'More';
    });
    const sliderStyle = ref({ opacity: 0 });
    function alignSlider(name, animate) {
      const index = navItems.value.findIndex(item => item.name === name);
      const item = tabsNav.value?.querySelectorAll('.nav-item')[index];
      if (!item) return;
      sliderStyle.value = {
        width: item.offsetWidth + 'px',
        transform: 'translateX(' + item.offsetLeft + 'px)',
        opacity: 1,
        transition: animate ? '' : 'none'
      };
    }

    // RouterLink owns navigation. Give immediate feedback while a lazy route loads.
    function previewTab(event, item) {
      if (!event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey && event.button === 0) {
        alignSlider(item.name, true);
      }
    }
    watch(activeName, name => alignSlider(name, true), { flush: 'post' });
    let observer;
    onMounted(() => {
      const measure = () => alignSlider(activeName.value, false);
      measure();
      observer = new ResizeObserver(measure);
      observer.observe(tabsNav.value);
      tabsNav.value.querySelectorAll('.nav-item').forEach(item => observer.observe(item));
    });
    onBeforeUnmount(() => observer?.disconnect());

    return { sideGroups, navItems, tabsNav, activeName, previewTab, sliderStyle, getIcon, showInviteBadge, showShopBadge };
  }
};
</script>



<style lang="scss" scoped>

.side-nav { display: none; }
@media (min-width: 1100px) {
  .side-nav {
    position: fixed; inset: 0 auto 0 0; width: var(--rail); box-sizing: border-box;
    display: flex; flex-direction: column; padding-top: 82px;
    background: rgba(var(--card-background-rgb), .84);
    border-right: 1px solid var(--border-color);
    transform: translateX(-100%); opacity: 0; visibility: hidden;
    h2 { font-size: 12px; font-weight: 550; color: var(--secondary-text-color); margin: 0 12px 7px; }
    section + section { margin-top: 22px; }
  }
  .side-links { overflow-y: auto; padding: 0 12px 24px; }
  .side-link {
    display: flex; align-items: center; gap: 12px; padding: 10px 12px;
    font-size: 14px; color: var(--text-color); text-decoration: none; border-radius: 10px;
    &:hover { background: rgba(var(--theme-color-rgb), .06); }
    &.router-link-active { background: rgba(var(--theme-color-rgb), .12); color: var(--theme-color); font-weight: 600; }
  }
  .side-nav:not([inert]) { transform: none; opacity: 1; visibility: visible; }
  .side-nav:not([inert]) + .slide-tabs-container { opacity: 0; translate: 0 -12px; visibility: hidden; }
  @media (prefers-reduced-motion: no-preference) {
    .side-nav { transition: transform 300ms cubic-bezier(.2,.8,.2,1), opacity 200ms ease, visibility 300ms; }
    .slide-tabs-container { transition: opacity 160ms ease, translate 220ms var(--motion-out), visibility 200ms; }
  }
}

.slide-tabs-container {

  margin-bottom: 20px;

  position: fixed;

  top: 20px;

  left: 50%;

  transform: translateX(-50%);

  z-index: 10;

  width: auto;

  .slide-tabs-wrapper {

    background: rgba(var(--card-background-rgb), 0.7);

    backdrop-filter: blur(10px);

    -webkit-backdrop-filter: blur(10px);

    border-radius: 30px;

    padding: 5px;

    box-shadow: 0 2px 5px #0f19300a, 0 8px 28px -12px #0f19302b;

    border: 1px solid var(--border-color);

    display: inline-block;

    overflow: hidden;

  }



  .slide-tabs-nav {

    display: flex;

    position: relative;

    

    .indicator-container {

      position: absolute;

      top: 0;

      left: 0;

      width: 100%;

      height: 100%;

      pointer-events: none;

      z-index: 1;

    }

    

    .nav-item {

      padding: 6px 16px;

      @media (min-width: 769px) and (max-width: 904px) {
        padding-inline: 10px;
      }

      border-radius: 26px;

      font-weight: 500;

      font-size: 14px;

      color: var(--secondary-text-color);

      text-decoration: none;

      text-align: center;

      position: relative;

      z-index: 2;

      transition: color var(--motion-fast) var(--motion-out), scale var(--motion-base) var(--motion-out);

      @media (prefers-reduced-motion: no-preference) {
        &:active { scale: .96; transition-duration: var(--motion-press); }
      }

      white-space: nowrap;

      display: flex;

      align-items: center;

      gap: 5px;

      

      

      .badge-dot {

        position: absolute;

        top: -3px;

        right: -2px;

        background-color:#ff3030;

        color: white;

        border-radius: 10px;

        padding: 1px 5px;

        font-size: 8px;

        font-weight: bold;

        line-height: 1.2;

        box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);

        transform: scale(0.9);

        white-space: nowrap;

      }

      
      
      &:last-child {

        border: 1px solid var(--theme-color);

        background-color: rgba(var(--theme-color-rgb), 0.05);

        

        .nav-icon svg {

          color: var(--theme-color);

        }

        

        &:hover {

          background-color: rgba(var(--theme-color-rgb), 0.1);

        }

        

        &.active {

          background-color: rgba(var(--theme-color-rgb), 0.15);

        }

      }

      

      

      .nav-icon {

        display: flex;

        align-items: center;

        justify-content: center;

        

        svg {

          width: 18px;

          height: 18px;

          transition: color var(--motion-fast) var(--motion-out),
                      transform var(--motion-base) var(--motion-spring);

          transform: scale(1);

        }

      }

      

      &.active {

        color: var(--text-color);

        

        .nav-icon svg {

          color: var(--theme-color);

          transform: scale(1.1);

        }

      }

      

      &:hover {

        color: var(--text-color);

      }

    }

    

    .slider-indicator {

      position: absolute;

      top: 0;

      left: 0;

      height: 100%;

      background-color: rgba(var(--theme-color-rgb), 0.1);

      border-radius: 26px;

      z-index: 1;

      box-shadow: 0 4px 15px rgba(var(--theme-color-rgb), 0.1);

      border: 1px solid rgba(var(--theme-color-rgb), .42);

      will-change: transform, width, opacity;

      transition: transform var(--motion-glide) var(--motion-out),
                  width var(--motion-glide) var(--motion-out),
                  opacity var(--motion-fast) var(--motion-out);

    }

  }

}



@media (max-width: 768px) {

  .slide-tabs-container {

    .slide-tabs-nav {

      .nav-item {

        padding: 6px 10px;

        font-size: 12px;

        flex-direction: column;

        gap: 4px;

        justify-content: center;

        height: 64px;

        

        

        .badge-dot {

          top: -1px;

          right: auto; 

          left: 50%; 

          transform: translateX(-50%) scale(0.9); 

        }

        

        &:last-child {

          height: 64px;

          min-width: 64px;  

        }

        

        .nav-icon {

          display: block; 

          height: 24px;

          display: flex;

          align-items: center;

          justify-content: center;

          

          svg {

            width: 22px;

            height: 22px;

            transition: color 0.3s ease;

          }

        }

        

        .nav-text {

          font-weight: 500;

          line-height: 1.2;

        }

        

        &.active {

          .nav-text {

            color: var(--theme-color);

          }

          .nav-icon svg {

            transform: scale(1); 

          }

        }

      }

    }

  }

}



@media (max-width: 768px) {

  .slide-tabs-container {

    top: auto;

    bottom: 20px;  

    width: 92%;

    max-width: 450px;

    margin-bottom: 0;

    

    .slide-tabs-wrapper {

      width: 100%;

      display: block;

      border-radius: 20px;

      padding: 3px;

    }

    

    .slide-tabs-nav {

      width: 100%;

      justify-content: space-around;

      

      .slider-indicator {

        display: none; 

      }

    }

  }

}



@media (max-width: 480px) {

  .slide-tabs-container {

    bottom: 12px; 

    width: 94%;

    

    .slide-tabs-wrapper {

      border-radius: 18px;

    }

    

    .slide-tabs-nav {

      .nav-item {

        padding: 5px 8px;

        font-size: 11px;

        height: 58px;

      }

    }

  }

}

</style> 

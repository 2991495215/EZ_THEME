<template>

  <component :is="drawer ? 'dialog' : 'nav'" id="side-navigation" ref="sideNav" class="side-nav"
    :inert="!sideOpen" :aria-label="$t('menu.sidebar')" @cancel.prevent="$emit('dismiss')"
    @click.capture="onSideClick">
    <router-link v-if="drawer" class="drawer-header" to="/dashboard" :aria-label="$t('menu.dashboard')">
      <slot />
    </router-link>
    <div class="side-links">
      <section v-for="group in sideGroups" :key="group.key" :aria-labelledby="'side-' + group.key">
        <h2 :id="'side-' + group.key" class="side-group-title">{{ $t('menu.groups.' + group.key) }}</h2>
        <div class="side-options">
          <span v-if="group.selected >= 0" class="side-selection" aria-hidden="true"
                :style="{ transform: 'translateY(' + group.selected * 100 + '%)' }" />
          <router-link v-for="(item, index) in group.links" :key="item.name" :to="item.path" class="side-link"
                       :class="{ selected: index === group.selected }">
            <component :is="getIcon(item.icon)" :size="18" />
            {{ $t('menu.' + item.i18nKey) }}
          </router-link>
        </div>
      </section>
    </div>
    <div class="side-account">
      <router-link :to="items.profile.path" class="side-link">
        <component :is="getIcon(items.profile.icon)" :size="18" />
        {{ $t('menu.profile') }}
      </router-link>
      <button v-if="loggedIn" type="button" class="side-logout"
              :aria-label="$t('common.logoutText')" :title="$t('common.logoutText')" @click="$emit('logout')">
        <IconLogout :size="18" aria-hidden="true" />
      </button>
    </div>
  </component>
  <div class="slide-tabs-container">

    <div class="slide-tabs-wrapper">

      <div class="slide-tabs-nav" ref="tabsNav">

        <template v-for="item in navItems" :key="item.name">

          <router-link 

            :to="item.path"

            class="nav-item"

            :class="{ active: activeName === item.name, 'more-tab': item.name === 'More' }"

            @click.capture="previewTab($event, item)"

          >

            <template v-if="item.name === 'More'">
              <span v-for="back in [false, true]" :key="String(back)" class="more-face" :aria-hidden="back !== showBack">
                <span class="nav-icon"><component :is="getIcon(back ? 'IconArrowLeft' : 'IconMore')" /></span>
                <span class="nav-text">{{ $t(back ? 'common.back' : 'menu.more') }}</span>
              </span>
            </template>
            <template v-else>
              <span class="nav-icon"><component :is="getIcon(item.icon)" /></span>
              <span class="nav-text">{{ $t('menu.' + item.i18nKey) }}</span>
            </template>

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

import { useRoute, useRouter } from 'vue-router';

import { INVITE_CONFIG, SHOP_CONFIG, NAVIGATION_CONFIG, TRAFFICLOG_CONFIG, isXiaoV2board } from '@/utils/baseConfig';

import IconDashboard from '@/components/icons/IconDashboard.vue';

import IconShop from '@/components/icons/IconShop.vue';

import IconInvite from '@/components/icons/IconInvite.vue';

import IconFileText from '@/components/icons/IconFileText.vue';

import IconWallet from '@/components/icons/IconWallet.vue';

import IconUser from '@/components/icons/IconUser.vue';

import IconMore from '@/components/icons/IconMore.vue';

import {

  IconServer, IconAdjustmentsHorizontal,

  IconChartBar,

  IconReceipt, IconHeadset, IconArrowLeft, IconLogout

} from '@tabler/icons-vue';  



export default {

  name: 'SlideTabsNav',
  components: { IconLogout },
  props: { drawer: Boolean, sideOpen: Boolean, loggedIn: Boolean },
  emits: ['logout', 'dismiss'],

  setup(props, { emit }) {
    const sideNav = ref(null);
    watch(() => props.drawer && props.sideOpen, open => {
      const panel = sideNav.value;
      if (!(panel instanceof HTMLDialogElement)) return;
      if (open) panel.showModal();
      else panel.close();
    }, { flush: 'post' });
    function onSideClick(event) {
      if (!props.drawer) return;
      if (event.target.closest('a, .side-logout') || event.clientX >= sideNav.value.getBoundingClientRect().right) {
        emit('dismiss');
      }
    }


    const route = useRoute();
    const router = useRouter();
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
          customize: { title: 'Customize', path: '/customize', name: 'Customize', icon: 'IconAdjustmentsHorizontal', i18nKey: 'customize' },

          orders: { title: 'Orders', path: '/orders', name: 'Orders', icon: 'IconReceipt', i18nKey: 'orders' },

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
        baseNavItems.push({ path: '/more', name: 'More' });

        return baseNavItems;
    });

    const orderDetails = computed(() => route.name === 'Payment' && route.query.from === 'orders');
    const sideGroups = computed(() => {
      const nav = items.value;
      const current = orderDetails.value ? nav.orders.path
        : route.meta.activeNav === 'Shop' ? '/shop'
        : route.name === 'DocDetail' ? nav.docs.path
        : ['MobileTickets', 'TicketList'].includes(route.name) ? nav.tickets.path
        : route.matched.at(-1)?.path || route.path;
      return [
        { key: 'services', links: [...navItems.value.slice(0, 2), nav.nodes, nav.customize] },
        { key: 'personal', links: [nav.orders, TRAFFICLOG_CONFIG.enableTrafficLog && nav.traffic,
          isXiaoV2board() && nav.wallet, nav.invite].filter(Boolean) },
        { key: 'support', links: [nav.docs, nav.tickets] }
      ].map(group => ({ ...group, selected: group.links.findIndex(item => item.path === current) }));
    });

    const getIcon = (iconName) => {

      switch(iconName) {

        case 'IconDashboard': return IconDashboard;

        case 'IconReceipt': return IconReceipt;
        case 'IconShop': return IconShop;

        case 'IconInvite': return IconInvite;

        case 'IconArrowLeft': return IconArrowLeft;
        case 'IconMore': return IconMore;

        case 'IconFileText': return IconFileText;

        case 'IconHeadset': return IconHeadset;

        case 'IconServer': return IconServer;
        case 'IconAdjustmentsHorizontal': return IconAdjustmentsHorizontal;

        case 'IconChartBar': return IconChartBar;

        case 'IconWallet': return IconWallet;

        case 'IconUser': return IconUser;

        default: return null;

      }

    };

    

    const activeName = computed(() => {
      const name = orderDetails.value ? 'More' : route.meta.activeNav || route.name;
      return navItems.value.some(item => item.name === name) ? name : 'More';
    });
    const showBack = computed(() => activeName.value === 'More' && route.name !== 'More');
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
        // Only pop an actual More entry. Sidebar and direct visits use the link to /more.
        if (item.name === 'More' && showBack.value && window.history.state?.back === '/more') {
          event.preventDefault();
          router.back();
          return;
        }
        if (router.resolve(item.path).meta.requiresAuth && !localStorage.getItem('token')) return;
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

    return { sideNav, onSideClick, items, sideGroups, navItems, tabsNav, activeName, showBack, previewTab, sliderStyle, getIcon, showInviteBadge, showShopBadge };
  }
};
</script>



<style lang="scss" scoped>

@media screen {
  .side-nav {
    position: fixed; inset: 0 auto 0 0; width: var(--rail); box-sizing: border-box;
    display: flex; flex-direction: column; padding-top: 82px;
    background: rgba(var(--card-background-rgb), .84);
    border-right: 1px solid var(--border-color);
    transform: translateX(-100%); opacity: 0; visibility: hidden;
    section + section { margin-top: clamp(12px, 2.5vh, 24px); }
  }
  .side-group-title {
    display: flex; align-items: center; gap: 12px;
    margin: 0 12px 6px; color: var(--secondary-text-color);
    font-size: 12px; font-weight: 600; line-height: 20px;
    &::after { content: ''; flex: 1; height: 1px; background: var(--border-color); }
  }
  @media (max-height: 700px) {
    .side-nav section + section { margin-top: 8px; }
    .side-group-title { margin-bottom: 2px; }
  }
  .side-links { flex: 1; min-height: 0; overflow-y: auto; padding: 0 12px 12px; }
  .side-account {
    display: flex; align-items: center; gap: 8px;
    flex: none;
    margin: 0 12px;
    padding: 12px 0 20px;
    border-top: 1px solid var(--border-color);
    .side-link { flex: 1; }
  }
  .side-logout {
    display: grid; place-items: center; flex: none; width: 40px; height: 40px;
    border: 0; border-radius: 10px; background: transparent; cursor: pointer;
    color: var(--secondary-text-color);
    transition: background-color var(--motion-fast) ease, color var(--motion-fast) ease;
    &:hover, &:focus-visible { color: var(--error-color); background: rgba(var(--error-color-rgb), .08); }
  }
  .side-options { position: relative; display: grid; grid-auto-rows: 1fr; }
  .side-selection {
    position: absolute; grid-row: 1 / 2; inset: 0; pointer-events: none;
    @media (prefers-reduced-motion: no-preference) {
      transition: transform var(--motion-base) var(--motion-out), opacity var(--motion-fast) ease;
      @starting-style { opacity: 0; }
    }
  }
  .side-link, .side-selection {
    &::before { content: ''; position: absolute; inset: 2px 0; border-radius: 10px; }
  }
  .side-selection::before, .side-account .router-link-active::before {
    background: rgba(var(--theme-color-rgb), .11);
    box-shadow: inset 0 0 0 1px rgba(var(--theme-color-rgb), .075);
  }
  .side-link {
    position: relative; isolation: isolate;
    display: flex; align-items: center; gap: 12px; padding: 10px 12px;
    font-size: 14px; color: var(--text-color); text-decoration: none; border-radius: 10px;
    &::before { z-index: -1; }
    &.selected, &.router-link-active { color: var(--accent-ink, var(--theme-color)); font-weight: 600; }
    &:focus-visible { outline: 2px solid var(--theme-color); outline-offset: -2px; }
    @media (hover: hover) {
      &:hover:not(.selected, .router-link-active)::before { background: rgba(var(--text-color-rgb), .04); }
    }
    @media (prefers-reduced-motion: no-preference) {
      transition: color var(--motion-fast) ease;
      &::before { transition: background-color var(--motion-fast) ease; }
    }
  }
}
@media (width < 1100px) {
  dialog.side-nav {
    display: none; margin: 0; border: 0; padding: 0;
    width: min(74vw, 320px); max-width: none; max-height: none; height: 100dvh;
    background: var(--card-background); color: var(--text-color);
    visibility: visible; opacity: 1; overscroll-behavior: contain;
    &::backdrop { background: rgba(9, 15, 30, 0); touch-action: none; }
    &[open] {
      display: flex; transform: none;
      &::backdrop { background: rgba(9, 15, 30, .42); }
    }
    @media (prefers-reduced-motion: no-preference) {
      transition: transform 210ms ease-in, display 210ms allow-discrete, overlay 210ms allow-discrete;
      &[open] { transition: transform 280ms var(--motion-out); }
      &::backdrop { transition: background-color 210ms ease, display 210ms allow-discrete, overlay 210ms allow-discrete; }
      @starting-style {
        &[open] { transform: translateX(-100%); }
        &[open]::backdrop { background: rgba(9, 15, 30, 0); }
      }
    }
  }
  .drawer-header {
    text-decoration: none;
    display: flex; align-items: center; gap: 7px; flex: none;
    padding: calc(20px + env(safe-area-inset-top)) 14px 22px 20px;
    font-size: 17px; font-weight: 700; color: var(--accent-ink, var(--theme-color));
  }
  .side-links { overscroll-behavior: contain; }
  .side-link { box-sizing: border-box; min-height: 44px; font-size: 15px; }
  .side-account { padding-bottom: calc(12px + env(safe-area-inset-bottom)); }
}
@media (min-width: 1100px) {
  .side-nav:not([inert]) { transform: none; opacity: 1; visibility: visible; }
  .side-nav:not([inert]) + .slide-tabs-container { opacity: 0; translate: 0 -12px; visibility: hidden; }
  @media (prefers-reduced-motion: no-preference) {
    .side-nav { transition: transform var(--motion-sidebar) cubic-bezier(.2,.8,.2,1), opacity 200ms ease, visibility var(--motion-sidebar); }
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

      @media (min-width: 769px) and (max-width: 960px) {
        padding-inline: clamp(7px, 5vw - 32px, 14px);
        &:lang(en) .nav-icon { display: none; }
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

      // Both labels size the same grid cell so the indicator stays put in every language.
      &.more-tab { display: grid; }
      .more-face {
        grid-area: 1 / 1;
        display: flex; flex-direction: inherit; align-items: center; justify-content: center; gap: inherit;
        &[aria-hidden="true"] { visibility: hidden; opacity: 0; pointer-events: none; }
        @media (prefers-reduced-motion: no-preference) {
          transition: opacity var(--motion-fast) ease-out 45ms, translate var(--motion-base) var(--motion-out);
          &[aria-hidden="true"] {
            translate: -5px 0;
            transition: opacity 110ms ease-in, translate var(--motion-fast) ease-in, visibility 0s 110ms;
            &:last-child { translate: 5px 0; }
          }
        }
      }

      

      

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

    bottom: calc(20px + env(safe-area-inset-bottom, 0px));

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

    bottom: calc(12px + env(safe-area-inset-bottom, 0px));

    width: 94%;

    

    .slide-tabs-wrapper {

      border-radius: 18px;

    }

    

    .slide-tabs-nav {

      .nav-item {

        padding: 5px 8px;

        font-size: 11px;

        height: 48px;
        min-height: 48px;
        gap: 2px;
        .nav-icon, .nav-icon svg { height: 20px; }
        .nav-icon svg { width: 20px; }

      }

    }

  }

}

</style> 

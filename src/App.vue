<template>
  <div class="app-shell" :class="{ 'side-open': sideOpen }">
    <Transition name="route-progress">
      <div v-if="showProgress" class="route-progress" aria-hidden="true"></div>
    </Transition>
    <!-- 静态布局容器，包含不需要过渡效果的菜单和按钮 -->
    <div class="static-layout" v-if="$route.matched.some(record => record.path === '/')">
      <div class="site-brand">
        <button type="button" class="side-toggle" :aria-label="$t('menu.sidebar')" :title="$t('menu.sidebar')"
          :aria-expanded="sideOpen" aria-controls="side-navigation" @click="sideOpen = !sideOpen">
          <IconLayoutSidebar :size="19" :stroke-width="1.8" />
        </button>
        <router-link class="site-logo" to="/dashboard" :aria-label="$t('menu.dashboard')">
          <img v-if="siteConfig.showLogo" :src="siteConfig.logoPath" alt="" class="site-logo-img" />
          <span class="site-logo-name">{{ siteConfig.siteName }}</span>
        </router-link>
      </div>
      
      <!-- 顶部导航栏 - 保持不变 -->
      <SlideTabsNav :drawer="useDrawer" :side-open="sideOpen" :logged-in="!isGuest"
        @dismiss="drawerOpen = false" @logout="logout">
        <img v-if="siteConfig.showLogo" :src="siteConfig.logoPath" alt="" width="24" height="24" />
        <span class="site-logo-name">{{ siteConfig.siteName }}</span>
      </SlideTabsNav>
      
      <!-- 顶部工具栏：语言选择器、主题切换和用户头像 -->
      <div class="top-toolbar">
        <LineSwitch />
        <ThemeToggle />
        <LanguageSelector />
        <button v-if="isGuest" class="btn btn-secondary guest-login-btn" :aria-label="$t('common.login')" @click="$router.push('/login')">
          <IconLogin :size="20" aria-hidden="true" />
        </button>
        <UserAvatar v-else @logout="logout" />
      </div>
    </div>

    <!-- 认证页面顶部工具栏，确保认证页面也有语言切换器 -->
    <div class="auth-toolbar" v-if="!$route.meta.requiresAuth && $route.path.includes('/auth')">
      <div class="top-toolbar">
        <ThemeToggle />
        <LanguageSelector />
      </div>
    </div>

    <router-view v-slot="{ Component, route }">
      <component :is="Component" :key="route.matched[0]?.path || route.path" :is-active="true" />
    </router-view>

    <Transition name="overlay-fade" appear @after-leave="el => el.close()">
      <dialog v-if="loginPromptOpen" class="login-prompt" aria-labelledby="login-prompt-title"
        @vue:mounted="({ el }) => el.showModal()"
        @cancel.prevent="loginPromptOpen = false" @click.self="loginPromptOpen = false">
        <div class="login-prompt-card">
          <h2 id="login-prompt-title"><IconLock :size="20" aria-hidden="true" />{{ $t('auth.requiresAuth') }}</h2>
          <button type="button" class="btn btn-secondary" @click="loginPromptOpen = false">{{ $t('common.cancel') }}</button>
          <button type="button" class="btn btn-primary" @click="$router.push('/login')">{{ $t('auth.loginNow') }}</button>
        </div>
      </dialog>
    </Transition>

    <!-- 全局Toast通知 - 放在最外层，确保不受页面切换影响 -->
    <Toast />
    
    <!-- 返回顶部按钮 -->
    <BackToTop />
    
    <!-- 客服图标 -->
    <CustomerServiceIcon v-if="$route.path !== '/customer-service'" />
    
    <!-- Crisp嵌入组件（第二种客服系统方案） -->
    <CrispEmbed v-if="customerServiceConfig.embedMode === 'embed'" />
    
    
    <!-- SVG图标定义 -->
    <IconDefinitions />
  </div>
</template>

<script>
import { onMounted, onUnmounted, ref, computed, provide, watch } from 'vue';
import { useLocalStorage, useMediaQuery } from '@vueuse/core';
import { useI18n } from 'vue-i18n';
import { useStore } from '@/store/useLegacyStore';
import { useTheme } from '@/composables/useTheme';
import { loginPromptOpen } from '@/router';
import { useRouter, useRoute } from 'vue-router';
import { SITE_CONFIG, CUSTOMER_SERVICE_CONFIG } from '@/utils/baseConfig';
import { checkAuthAndReloadMessages } from '@/utils/authUtils';
import { checkUserLoginStatus } from '@/api/auth';
import { handleRedirectPath } from '@/utils/redirectHandler';
import Toast from '@/components/common/Toast.vue';
import IconDefinitions from '@/components/icons/IconDefinitions.vue';
import SlideTabsNav from '@/components/common/SlideTabsNav.vue';
import ThemeToggle from '@/components/common/ThemeToggle.vue';
import LineSwitch from '@/components/common/LineSwitch.vue';
import LanguageSelector from '@/components/common/LanguageSelector.vue';
import UserAvatar from '@/components/common/UserAvatar.vue';
import BackToTop from '@/components/common/BackToTop.vue';
import CustomerServiceIcon from '@/components/common/CustomerServiceIcon.vue';
import CrispEmbed from '@/components/common/CrispEmbed.vue';
import { IconCat, IconRocket, IconPlanet, IconFlower, IconMountain, IconLogin, IconLayoutSidebar, IconLock } from '@tabler/icons-vue';
import NProgress from 'nprogress';
import 'nprogress/nprogress.css';
import pageCache from '@/utils/pageCache';
import { useToast } from '@/composables/useToast';

NProgress.configure({ 
  showSpinner: false,
  easing: 'ease',      
  speed: 120,
  minimum: 0.2         
});

export default {
  name: 'App',
  components: {
    Toast,
    IconDefinitions,
    SlideTabsNav,
    ThemeToggle,
    LineSwitch,
    LanguageSelector,
    UserAvatar,
    BackToTop,
    CustomerServiceIcon,
    CrispEmbed,
    IconLogin, IconLayoutSidebar, IconLock
  },
  setup() {
    const router = useRouter();
    const route = useRoute();
    const store = useStore();
    const isGuest = computed(() => !store.getters.isLoggedIn);
    const { t } = useI18n();
    const { showToast } = useToast();
    const logout = async () => {
      if (isGuest.value) return;
      try {
        await store.dispatch('logout');
        showToast(t('auth.logoutSuccess'), 'success', 3000);
        setTimeout(() => router.push('/login'), 500);
      } catch (error) {
        console.error('退出登录失败:', error);
        showToast(t('common.error'), 'error');
      }
    };
    const { applyTheme } = useTheme();
    const siteConfig = ref(SITE_CONFIG);
    const cachedRoutes = computed(() => pageCache.getCachedRoutes());
    
    const customerServiceConfig = computed(() => CUSTOMER_SERVICE_CONFIG);
    
    const desktopSideOpen = useLocalStorage('zinc.sidebarOpen', false, { writeDefaults: false });
    const useDrawer = useMediaQuery('(width < 1100px)');
    const drawerOpen = ref(false);
    const sideOpen = computed({
      get: () => useDrawer.value ? drawerOpen.value : desktopSideOpen.value,
      set: open => { (useDrawer.value ? drawerOpen : desktopSideOpen).value = open; }
    });
    watch([useDrawer, loginPromptOpen], () => { drawerOpen.value = false; });
    const showProgress = ref(false);
    let pendingRoute;
    let progressTimer;
    const finishProgress = to => {
      // A cancelled navigation can finish after its replacement has started.
      if (to !== pendingRoute) return;
      pendingRoute = undefined;
      clearTimeout(progressTimer);
      showProgress.value = false;
    };
    const removeBefore = router.beforeEach((to, from, next) => {
      if (to.meta.keepAlive && to.name) {
        pageCache.addRouteToCache(to.name);
      }
      
      if (from.name && from.meta.keepAlive === false) {
        pageCache.removeRouteFromCache(from.name);
      }
      
      pendingRoute = to;
      clearTimeout(progressTimer);
      progressTimer = setTimeout(() => { showProgress.value = true; }, 110);
      next();
    });
    
    const removeAfter = router.afterEach(finishProgress);
    const removeError = router.onError((error, to) => finishProgress(to));
    
    const handleRedirectParam = () => {
      let redirectParam = null;
      
      const hashParts = window.location.hash.split('?');
      if (hashParts.length > 1) {
        const hashParams = new URLSearchParams(hashParts[1]);
        redirectParam = hashParams.get('redirect');
      }
      
      if (!redirectParam) {
        redirectParam = route.query.redirect;
      }
      
      if (redirectParam && typeof redirectParam === 'string') {
        const targetPath = handleRedirectPath(redirectParam);
        
        if (route.path !== targetPath) {
          router.replace(targetPath);
        }
      }
    };
    
    watch(() => route.fullPath, () => {
      drawerOpen.value = false;
      handleRedirectParam();
    });
    
    const avatarChoices = { cat: IconCat, rocket: IconRocket, planet: IconPlanet, flower: IconFlower, mountain: IconMountain };
    const avatarKey = useLocalStorage('zinc.avatar', 'default', { writeDefaults: false });
    provide('avatarChoices', avatarChoices);
    provide('avatarKey', avatarKey);
    provide('avatarIcon', computed(() => Object.hasOwn(avatarChoices, avatarKey.value) ? avatarChoices[avatarKey.value] : null));
    
    const languageChangedSignal = ref(0);
    
    const onLanguageChanged = () => {
      languageChangedSignal.value++;
      
    };
    
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        checkAuthAndReloadMessages();
        
        checkUserLoginStatus().then(result => {
          if (result.isLoggedIn === false && result.message) {
            if (showToast) {
              showToast(result.message, 'warning');
            }
          }
        }).catch(err => {
          console.error('检查登录状态出错:', err);
        });
      }
    };
    
    provide('languageChangedSignal', languageChangedSignal);
    
    const clearCache = () => {
      pageCache.clearCache();
    };
    
    const removeCachedRoute = (routeName) => {
      pageCache.removeRouteFromCache(routeName);
    };
    
    provide('clearCache', clearCache);
    provide('removeCachedRoute', removeCachedRoute);
    
    onMounted(() => {
      window.addEventListener('languageChanged', onLanguageChanged);
      
      applyTheme(store.getters.currentTheme);
      
      checkAuthAndReloadMessages();
      
      document.addEventListener('visibilitychange', handleVisibilityChange);
      
      checkUserLoginStatus().then(result => {
        if (result.isLoggedIn === false && result.message) {
          if (showToast) {
            showToast(result.message, 'warning');
          }
        }
      }).catch(err => {
        console.error('检查登录状态出错:', err);
      });
      
      handleRedirectParam();
    });
    
    onUnmounted(() => {
      clearTimeout(progressTimer);
      removeBefore();
      removeAfter();
      removeError();
      window.removeEventListener('languageChanged', onLanguageChanged);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    });
    
    return {
      useDrawer, drawerOpen, sideOpen, showProgress, loginPromptOpen,
      isGuest, logout,
      siteConfig,
      cachedRoutes,
      customerServiceConfig
    };
  }
};
</script>

<style lang="scss">
@use "sass:math";
@use "@/assets/styles/base/variables.scss" as *;
@use "@/assets/styles/base/reset.scss" as *;
@use "@/assets/styles/base/animations.scss" as *;
@use "@/assets/styles/base/scrollbar.scss" as *;


.login-prompt {
  position: fixed; inset: 0; margin: 0; padding: 18px; border: 0;
  width: 100%; height: 100%; max-width: none; max-height: none; box-sizing: border-box;
  background: var(--overlay-color); color: var(--text-color); overscroll-behavior: contain;
  &[open] { display: grid; place-items: center; }
  &::backdrop { background: transparent; }
  .login-prompt-card {
    width: min(320px, 100%); box-sizing: border-box; border-radius: 20px;
    background: var(--card-background); box-shadow: 0 18px 60px rgba(12, 24, 48, .16);
    display: grid; grid-template-columns: 1fr 1fr; gap: 22px 10px; padding: 26px 20px 20px;
  }
  h2 {
    grid-column: 1 / -1; margin: 0; font-size: 17px; font-weight: 600;
    display: flex; gap: 8px; align-items: center; justify-content: center;
    svg { color: var(--theme-color); }
  }
  .btn { padding: 10px 4px; font-size: 14px; border-radius: 12px; }
  @media (prefers-reduced-motion: no-preference) {
    .login-prompt-card { transition: translate var(--motion-base) var(--motion-out); }
    &.overlay-fade-enter-from .login-prompt-card { translate: 0 6px; }
  }
}

.page-transitioning {
  overflow: hidden;
}

html:has(.login-page.can-return) { overscroll-behavior-y: contain; }
.page-transition-mask {
  position: fixed;
  inset: 0;
  z-index: 1000;
  background-color: var(--background-color);
  pointer-events: none;
  opacity: 0;
  transition: opacity .6s cubic-bezier(.4, 0, .2, 1);
  &.active { opacity: 1; pointer-events: auto; }
}
@media (prefers-reduced-motion: reduce) {
  .page-transition-mask { transition: none; }
}

.app-shell {
  min-height: 100vh;
  background-color: var(--background-color);
}

@media (max-width: 768px), (max-height: 500px) {
  body:has(.app-shell > :is(.landing-page, .login-page)) {
    min-height: 100dvh;
    #app, .app-shell {
      display: flex;
      flex-direction: column;
      min-height: 0;
      flex: 1 0 auto;
    }
    .public-compliance-footer {
      padding: 5px 8px calc(7px + env(safe-area-inset-bottom, 0px));
      text-align: center;
      font-size: 11px;
    }
  }
}

// Keep the scroll area just short of the viewport so Edge leaves its controls in place.
@media (max-width: 768px) {
  html:has(.main-board) { overflow: hidden; }
  body:has(.main-board) {
    position: fixed;
    inset: 0 0 1px;
    height: auto;
    min-height: 0;
    overflow-y: auto;
    scrollbar-gutter: stable;
    overscroll-behavior-y: contain;
    scroll-padding-top: 66px;
  }
  body:has(.main-board) :is(#app, .app-shell, .main-board) { min-height: 100%; }
}

body.dark-theme .app-shell {
  --accent-ink: color-mix(in srgb, var(--theme-color) 50%, white);
  background-color: #171A1D;
}


.static-layout {
  position: fixed;
  width: 100%;
  top: 0;
  left: 0;
  z-index: 100;
}


.site-brand { display: contents; }
.side-toggle { display: none; }
.side-toggle[aria-expanded="true"] {
  border-color: transparent;
  background-color: transparent;
  box-shadow: none;
}
.side-page-heading { display: none; }
@media (min-width: 1100px) {
  .side-page-heading {
    display: block;
    visibility: hidden;
    opacity: 0;
    max-width: calc(100% - 210px);
    height: 74px;
    margin-top: -74px;
    margin-left: max(var(--page-padding), (100% - var(--page-limit)) / 2);
    color: var(--text-color);
    h1, p { margin: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    h1 { font-size: 25px; line-height: 32px; font-weight: 700; }
    p { margin-top: 3px; font-size: 13px; line-height: 19px; color: var(--secondary-text-color); }
  }
}
body:has(#side-navigation[open]) { overflow-y: hidden; }
@media (width > 768px) {
  body { --rail: 224px; }
  .app-shell {
    --board-gutter: clamp(14px, 10vw - 70px, 4rem);
  }
  .site-brand {
    position: fixed; z-index: 111; top: 20px; left: 12px;
    --brand-height: 40px;
    display: flex; align-items: center; gap: 8px;
    max-width: calc(var(--rail) - 24px);
  }
  .static-layout .site-logo {
    position: static; min-width: 0;
    box-sizing: border-box; height: var(--brand-height); padding-block: 6px;
    .site-logo-img { flex: none; }
  }
  .side-toggle {
    flex: none;
    display: grid; place-items: center; box-sizing: border-box; padding: 0;
    width: var(--brand-height); height: var(--brand-height);
    border: 1px solid rgba(var(--text-color-rgb), .10); border-radius: 10px;
    background: rgba(var(--card-background-rgb), .76);
    box-shadow: 0 1px 3px rgba(20,35,65,.05);
    cursor: pointer; color: var(--secondary-text-color);
    &:hover, &:focus-visible {
      color: var(--theme-color); background: rgba(var(--theme-color-rgb), .09);
    }
  }
  @media (width < 905px) {
    .site-brand { max-width: 164px; gap: 5px; }
    .static-layout .site-logo { padding-inline: 6px; font-size: 15px; gap: 5px; }
    .static-layout .top-toolbar { right: 12px; gap: 8px; }
  }
}
@media (min-width: 1100px) {
  .side-open .static-layout .site-logo {
    background-color: transparent;
    box-shadow: none;
    text-shadow: none;
    backdrop-filter: none;
    -webkit-backdrop-filter: none;
  }
  .side-open .side-page-heading {
    visibility: visible;
    opacity: 1;
  }
  .side-open .main-board > .content-area,
  body:has(.side-open .main-board) .public-compliance-footer { margin-left: var(--rail); }
  body .public-compliance-footer { width: auto; align-self: stretch; }
  @media (prefers-reduced-motion: no-preference) {
    .side-page-heading { transition: opacity 120ms ease, visibility 0s 120ms; }
    .side-open .side-page-heading { transition: opacity 170ms ease 90ms; }
    .site-logo, .side-toggle {
      transition: background-color 180ms ease, border-color 180ms ease, box-shadow 180ms ease, color 180ms ease;
    }
    .main-board > .content-area, body .public-compliance-footer {
      transition: margin-left var(--motion-sidebar) cubic-bezier(.2,.8,.2,1), color 200ms ease;
    }
  }
}

.site-logo {
  text-decoration: none;
  position: fixed;
  top: 20px;  
  left: 25px;
  font-size: 18px;
  font-weight: 700;
  color: var(--accent-ink, var(--theme-color));
  z-index: 110;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.1);
  letter-spacing: -0.5px;
  background-color: rgba(255, 255, 255, 0.7);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  padding: 8px 12px;
  border-radius: 10px;  
  box-shadow: 0 2px 5px rgba(0, 0, 0, 0.05);
  display: flex;
  align-items: center;
  gap: 8px;

  .site-logo-img {
    height: 28px;
    width: 28px;
    border-radius: 6px;
    object-fit: cover;
  }
}


.site-logo-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dark-theme .site-logo {
  background-color: rgba(30, 30, 30, 0.7);
}


.toolbar-menu-trigger {
  display: grid;
  place-items: center;
  grid-template: 100% / 100%;
  > * { grid-area: 1 / 1; }
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background-color: var(--card-background);
  border: 1px solid var(--border-color);
  color: var(--text-color);
  cursor: pointer;
  transition: all 0.3s ease;
  padding: 6px;
  overflow: hidden;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.08);
  &:hover, &[aria-expanded=true] {
    background-color: rgba(var(--theme-color-rgb), 0.1);
    border-color: var(--theme-color);
    transform: translateY(-2px);
    box-shadow: 0 3px 8px rgba(0, 0, 0, 0.15);
  }
}

@media (prefers-reduced-motion: no-preference) {
  .toolbar-icon-enter-active, .toolbar-icon-leave-active {
    transition: opacity .3s ease, transform .3s ease;
  }
  .toolbar-icon-enter-from { opacity: 0; transform: scale(.8); }
  .toolbar-icon-leave-to { opacity: 0; transform: scale(1.2); }
}

.toolbar-menu-panel {
  display: grid;
  gap: 4px;
  width: max-content;
  box-sizing: border-box;
  :focus-visible { outline-offset: -3px; }
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  min-width: 130px;
  background: rgba(var(--card-background-rgb), 0.9);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border-radius: 12px;
  box-shadow: none;
  border: 1px solid var(--border-color);
  z-index: 200;
  overflow: hidden;
  padding: 6px;
}

.toolbar-menu-item {
  background: transparent;
  border: 0;
  color: var(--text-color);
  text-decoration: none;
  font: inherit;
  line-height: 22px;
  padding: 10px 12px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s ease;
  white-space: nowrap;
  font-size: 14px;
  display: flex;
  align-items: center;
  gap: 12px;
  &:hover {
    background-color: rgba(var(--theme-color-rgb), 0.1);
    transform: none;
  }
  &.active, &[aria-current=page], &[aria-pressed=true] {
    background-color: rgba(var(--theme-color-rgb), 0.2);
    color: var(--theme-color);
    font-weight: 500;
  }
}

.top-toolbar {
  position: fixed;
  top: 20px;
  right: 25px;
  display: flex;
  align-items: center;
  gap: 12px;
  z-index: 110;

  .guest-login-btn {
    box-sizing: border-box;
    display: grid;
    place-items: center;
    width: 40px;
    height: 40px;
    padding: 0;
    border-radius: 50%;
    background-color: var(--card-background);
  }

}


@media (max-width: 768px) {
  .static-layout {
    // Only the floating controls should intercept taps above the scrolling page.
    pointer-events: none;
    > .site-brand > *, > .top-toolbar > *, > .side-nav, > .slide-tabs-container { pointer-events: auto; }
    box-sizing: border-box;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 12px 16px 0;
  }

  .site-brand { display: flex; align-items: center; gap: 7px; min-width: 0; }
  .side-toggle {
    display: grid; place-items: center; flex: none;
    width: 38px; height: 38px; padding: 0; border-radius: 10px;
    color: var(--text-color); background: var(--card-background);
    border: 1px solid var(--border-color); cursor: pointer;
  }
  .site-logo {
    position: static;
    min-width: 0;
    gap: 6px;
    font-size: 16px;
    padding: 6px 8px;
    border-radius: 8px;
  }

  .site-logo .site-logo-img {
    height: 24px;
    width: 24px;
    flex: none;
  }

  @media (max-width: 380px) {
    .site-logo .site-logo-name { display: none; }
  }
  @media (max-width: 355px) {
    .static-layout { padding-inline: 10px; }
    .site-logo { font-size: 14px; padding-inline: 4px; gap: 3px; }
    .site-logo .site-logo-img { width: 19px; height: 19px; }
  }
  .static-layout > .top-toolbar {
    position: static;
    flex: none;
    gap: 8px;
  }

  .top-toolbar {
    top: 12px;  
    right: 20px;
    gap: 10px;
  }
  
  
  .content-container {
    padding-bottom: 70px !important;
    margin-bottom: 10px !important;
  }
}


.page-transition-enter-active,
.page-transition-leave-active {
  transition: opacity 0.3s ease;
}

.page-transition-enter-from {
  opacity: 0;
}

.page-transition-leave-to {
  opacity: 0;
}


.language-transitioning .language-transition-item {
  animation: language-fade 0.3s ease-out;
}

@keyframes language-fade {
  0% {
    opacity: 0.2;
  }
  100% {
    opacity: 1;
  }
}


:root {
  --overlay-color: rgba(0, 0, 0, .55);
  --overlay-motion: 300ms ease;
}
// CAPTCHA widgets keep their mounted lifecycle while the challenge closes.
.captcha-modal {
  animation: overlay-in var(--overlay-motion);
  &.closing { animation: overlay-out var(--overlay-motion) forwards; }
}
@keyframes overlay-in { from { opacity: 0; } }
@keyframes overlay-out { to { opacity: 0; } }
.overlay-fade-enter-active,
.overlay-fade-leave-active { transition: opacity var(--overlay-motion); }
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.overlay-fade-enter-from,
.overlay-fade-leave-to,
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}


html {
  scroll-behavior: smooth;
}


.auth-toolbar {
  position: fixed;
  top: 0;
  right: 0;
  z-index: 100;
  
  .top-toolbar {
    position: fixed;
    top: 20px;
    right: 25px;
    display: flex;
    gap: 12px;
    z-index: 110;
  }
}


.eztheme-btn {
  text-decoration: none !important;
  border-bottom: none !important;
  background-image: none !important;
  background-repeat: no-repeat !important;
  background-position: initial !important;
  background-size: initial !important;
  
  &:hover, &:active, &:focus, &:visited {
    text-decoration: none !important;
    border-bottom: none !important;
  }
  
  &::after, &::before {
    display: none !important;
    content: none !important;
  }
}


.route-progress {
  position: fixed;
  inset: 0 0 auto;
  z-index: 1031;
  pointer-events: none;
  height: 2px;
  background: var(--theme-color);
  box-shadow: 0 1px 6px rgba(var(--theme-color-rgb), .26);
  transform-origin: left;
  transform: scaleX(.96);
}

.route-progress-enter-from { transform: scaleX(0); }
.route-progress-enter-active {
  // Ease into motion, pass halfway around 550ms, then coast below 96% until ready.
  transition: transform 16s cubic-bezier(.025, .85, .05, 1);
  transition-timing-function: linear(
    0, .034 .5%, .109 1%, .304 2%, .46 3%, .57 4%, .648 5%,
    .744 7%, .811 10%, .864 15%, .893 20%, .926 30%, .961 50%, .985 75%, 1
  );
}
.route-progress-leave-active {
  transition: transform 320ms cubic-bezier(.25, .55, .35, 1), opacity 150ms linear 220ms;
}
.route-progress-leave-to { transform: scaleX(1); opacity: 0; }

@media (prefers-reduced-motion: reduce) {
  .route-progress { transition: none; }
}

#nprogress {
  pointer-events: none;
  
  .bar {
    background: var(--theme-color);
    position: fixed;
    z-index: 1031;
    top: 0;
    left: 0;
    width: 100%;
    height: 2px;
    box-shadow: 0 0 10px var(--theme-color), 0 0 5px var(--theme-color);
  }
  
  
  .spinner {
    display: block;
    position: fixed;
    z-index: 1031;
    top: 10px;  
    left: 10px; 
    
    .spinner-icon {
      width: 18px;
      height: 18px;
      box-sizing: border-box;
      border: solid 2px transparent;
      border-top-color: var(--theme-color);
      border-left-color: var(--theme-color);
      border-radius: 50%;
      animation: nprogress-spinner 400ms linear infinite;
    }
  }
}

@keyframes nprogress-spinner {
  0% {
    transform: rotate(0deg);
  }
  100% {
    transform: rotate(360deg);
  }
}


.nprogress-custom-parent {
  overflow: hidden;
  position: relative;
}

.nprogress-custom-parent #nprogress .bar {
  position: absolute;
}
</style> 

<style>
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
body {
  --skeleton-highlight: rgba(255, 255, 255, 0.15);
  --content-skeleton-color: rgba(0, 0, 0, 0.05);
}
body.dark-theme {
  --skeleton-highlight: rgba(255, 255, 255, 0.05);
  --content-skeleton-color: rgba(255, 255, 255, 0.08);
}
.content-skeleton {
  pointer-events: none;
}
.content-skeleton-block {
  position: relative;
  overflow: hidden;
  background-color: var(--content-skeleton-color);
  border-radius: 4px;
}
@media (prefers-reduced-motion: no-preference) {
  // Keep placeholder geometry from the first frame but skip flashes on fast reads.
  .content-skeleton-block { animation: placeholder-in 90ms ease-out 100ms backwards; }
  @keyframes placeholder-in { from { opacity: 0; } }
  .content-skeleton-block::after {
    content: '';
    position: absolute;
    inset: 0;
    background: linear-gradient(90deg, transparent, var(--skeleton-highlight), transparent);
    animation: content-skeleton-shimmer 2.5s infinite;
  }
}
@keyframes content-skeleton-shimmer {
  from { transform: translateX(-100%); }
  to { transform: translateX(100%); }
}
.skeleton-card, .skeleton-row, .skeleton-row-sm, .skeleton-row-xs, .skeleton-icon,
.skeleton-content, .skeleton-loading, .skeleton-loading * {
  animation: none !important;
}
</style>

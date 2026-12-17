<template>

  <div class="main-board">

    <!-- 域名授权验证提示 - 如果不需要域名授权功能，移除此组件即可 -->


    

    <!-- 内容区域 - 路由视图 -->

    <main class="content-area">

      <header v-if="$route.meta.titleKey" :key="$route.name" class="side-page-heading">
        <template v-if="$route.name === 'Payment' && $route.query.from === 'orders'">
          <h1 class="side-page-title">{{ $t('payment.detailTitle') }}</h1>
          <p>{{ $t('payment.detailIntro') }}</p>
        </template>
        <template v-else>
          <h1 class="side-page-title">{{ $t($route.name === 'DocDetail' ? 'menu.docs' : $route.meta.titleKey) }}</h1>
          <p>{{ $t('pageIntro.' + $route.name) }}</p>
        </template>
      </header>

      <router-view v-slot="{ Component, route }">
        <div class="view-wrapper">
          <keep-alive :include="['ShopView', 'UserDashboard', 'NodeList']" :max="3" :key="authScope">
            <component v-if="!route.meta.requiresAuth || auth.isLoggedIn" :is="Component" :key="route.name === 'NodeList' ? route.path : route.fullPath" />
          </keep-alive>
        </div>
      </router-view>
    </main>

  </div>

</template>



<script setup>
import { computed } from 'vue';
import { useAuthStore } from '@/stores';

const auth = useAuthStore();
const authScope = computed(() => auth.token || 'guest');
</script>



<style lang="scss" scoped>

.main-board {

  min-height: 100vh;
  min-height: 100svh;

  position: relative;

  overflow-x: hidden;

  z-index: 1;

  --board-glow:
    radial-gradient(ellipse 54% 460px at 16% 0%, rgba(var(--theme-color-rgb), .09), transparent),
    radial-gradient(ellipse 42% 500px at 100% 58vh, rgba(128, 112, 226, .06), transparent);
  background: var(--board-glow), var(--board-bg, var(--background-color));
}

:global(body.dark-theme) .main-board {
  --board-bg: #171a1d;
}

.content-area {
  --page-limit: 1200px;
  --page-padding: 20px;
  padding: 2rem 1rem;

  padding-top: 80px; 

  

  @media (min-width: 768px) {
    padding: 90px var(--board-gutter, 2rem) 2rem;
  }

}



// Animate the inserted view without remounting the layout or its KeepAlive cache.
@media (prefers-reduced-motion: no-preference) {
  .view-wrapper > :deep(:first-child) {
    animation: view-in var(--motion-page) var(--motion-out);
  }
}

@keyframes view-in {
  from { opacity: .25; translate: 0 7px; }
}

.view-wrapper {
  width: 100%;
  max-width: calc(var(--page-limit) + 2 * var(--page-padding));
  margin-inline: auto;

  height: 100%;

}

@media (min-width: 1100px) {
  .content-area .view-wrapper > :deep(:first-child) {
    padding-inline: var(--page-padding);
  }
}

@media (max-width: 768px) {
  .main-board {
    background-image: none;
    &::before {
      content: '';
      position: fixed;
      inset: 0;
      z-index: -1;
      pointer-events: none;
      background-image: var(--board-glow);
    }
  }
  .content-area { padding: 66px 14px 16px; }
  // These sections already sit inside the same gutter as the dashboard.
  .content-area .view-wrapper > :deep(:is(.orders-container, .mobile-ticket-container, .profile-container, .docs-container, .deposit-container)) {
    padding: 0;
  }
  // The shared layout and footer leave room for the fixed navigation.
  .content-area .view-wrapper > :deep(*) {
    padding-bottom: 0;
  }
}

</style> 

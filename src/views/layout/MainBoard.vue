<template>

  <div class="main-board">

    <!-- 域名授权验证提示 - 如果不需要域名授权功能，移除此组件即可 -->


    

    <!-- 内容区域 - 路由视图 -->

    <div class="content-area">

      <header v-if="$route.meta.titleKey" :key="$route.name" class="side-page-heading" :data-page="$route.name">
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

    </div>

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

  padding: 2rem 1rem;

  padding-top: 80px; 

  

  @media (min-width: 768px) {
    padding: 90px var(--board-gutter, 2rem) 2rem;
  }

}



// Animate the inserted view without remounting the layout or its KeepAlive cache.
@media (prefers-reduced-motion: no-preference) {
  .view-wrapper > :deep(:first-child) {
    animation: view-in var(--motion-base) var(--motion-out);
  }
}

@keyframes view-in {
  from { opacity: .25; translate: 0 7px; }
}

.view-wrapper {

  width: 100%;

  height: 100%;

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
  .view-wrapper :deep(.order-card) {
    .order-card-header, .order-card-footer { padding: 8px 14px; gap: 8px; }
    .order-number { flex-direction: row; align-items: baseline; gap: 6px; }
    .order-number .label { flex: none; margin: 0; }
    .order-card-body { padding: 6px 14px; }
    .info-row { padding-block: 4px; }
    .action-button { min-height: 38px; min-width: 0; }
  }
  // The shared layout and footer leave room for the fixed navigation.
  .content-area .view-wrapper > :deep(*) {
    padding-bottom: 0;
  }
}

</style> 

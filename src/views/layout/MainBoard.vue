<template>

  <div class="main-board">

    <!-- 域名授权验证提示 - 如果不需要域名授权功能，移除此组件即可 -->


    

    <!-- 内容区域 - 路由视图 -->

    <div class="content-area">

      <router-view v-slot="{ Component, route }">
        <div class="view-wrapper">
          <keep-alive :include="['ShopView', 'UserDashboard']" :max="2" :key="authScope">
            <component v-if="!route.meta.requiresAuth || auth.isLoggedIn" :is="Component" :key="route.fullPath" />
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

  background:
    radial-gradient(ellipse 54% 460px at 16% 0%, rgba(var(--theme-color-rgb), .09), transparent),
    radial-gradient(ellipse 42% 500px at 100% 58vh, rgba(128, 112, 226, .06), transparent),
    var(--board-bg, var(--background-color));
}

:global(body.dark-theme) .main-board {
  --board-bg: #171a1d;
}

.content-area {

  padding: 2rem 1rem;

  padding-top: 80px; 

  

  @media (min-width: 768px) {

    padding: 2rem;

    padding-top: 90px;

  }

  

  @media (min-width: 1200px) {

    padding: 2rem 4rem;

    padding-top: 90px;

  }

}



// Animate the inserted view without remounting the layout or its KeepAlive cache.
@media (prefers-reduced-motion: no-preference) {
  .view-wrapper > :deep(:first-child:not(.nodes-container)) {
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
  // The shared layout and footer leave room for the fixed navigation.
  .content-area .view-wrapper > :deep(*) {
    padding-bottom: 0;
  }
}

</style> 

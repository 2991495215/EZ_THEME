<template>
  <div class="landing-page" :class="{ 'dark-theme': theme === 'dark' }"
    @wheel.passive="onWheel" @touchstart.passive="startSwipe"
    @touchend.passive="onSwipe">
    <!-- 顶部工具栏 -->
    <div class="top-toolbar">
      <LineSwitch />
      <ThemeToggle />
      <LanguageSelector />
    </div>
    <div class="world-map" aria-hidden="true"></div>
    <main class="intro">
      <h1 class="site-title">
        <img v-if="siteConfig.showLogo" :src="siteConfig.logoPath" alt="" />
        {{ siteConfig.siteName }}
      </h1>
      <p>{{ $t('landing.mainText') }}</p>
    </main>
    <button type="button" class="enter" @click="openLogin">
      <IconChevronDown :size="32" :stroke-width="1.5" aria-hidden="true" />
      {{ $t('landing.scrollText') }}
    </button>
    <div class="page-transition-mask" :class="{ active: leaving }" aria-hidden="true"></div>
  </div>
</template>

<script setup>
import { ref, onBeforeUnmount } from 'vue';
import { storeToRefs } from 'pinia';
import { useThemeStore } from '@/stores';
import { useRouter } from 'vue-router';
import { IconChevronDown } from '@tabler/icons-vue';
import { SITE_CONFIG as siteConfig } from '@/utils/baseConfig';
import ThemeToggle from '@/components/common/ThemeToggle.vue';
import LineSwitch from '@/components/common/LineSwitch.vue';
import LanguageSelector from '@/components/common/LanguageSelector.vue';

const { theme } = storeToRefs(useThemeStore());
const router = useRouter();
const leaving = ref(false);
let timer;
let start;
function startSwipe(event) {
  start = event.touches.length === 1 ? event.touches[0] : null;
}
function onWheel(event) {
  if (!event.ctrlKey && event.deltaY > 0 && !event.target.closest('.top-toolbar')) openLogin();
}
function onSwipe(event) {
  if (!start || event.touches.length || event.target.closest('.top-toolbar')) return;
  const end = event.changedTouches[0];
  const distance = start.clientY - end.clientY;
  if (distance > 50 && distance > Math.abs(start.clientX - end.clientX)) openLogin();
  start = null;
}
function openLogin() {
  if (leaving.value) return;
  leaving.value = true;
  const delay = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 600;
  timer = setTimeout(async () => {
    try {
      await router.push('/login');
    } finally {
      leaving.value = false;
    }
  }, delay);
}
onBeforeUnmount(() => clearTimeout(timer));
</script>

<style scoped lang="scss">
.landing-page {
  position: relative;
  height: 100vh;
  height: 100dvh;
  overflow: hidden;
  display: grid;
  place-items: center;
  background: linear-gradient(180deg, rgba(var(--theme-color-rgb), .035), transparent 240px), var(--background-color);
  color: var(--text-color);
  transition: background-color .4s ease, color .4s ease;
}
.world-map {
  position: absolute;
  inset: 0;
  pointer-events: none;
  color: #5578bb;
  opacity: .16;
  transition: color .4s ease, opacity .4s ease;
  &::before, &::after {
    content: '';
    position: absolute;
    inset: 0;
  }
  &::before {
    opacity: .32;
    background: linear-gradient(currentColor 1px, transparent 1px), linear-gradient(90deg, currentColor 1px, transparent 1px);
    background-size: 72px 72px;
    background-position: center;
  }
  &::after {
    /* 两张相同的地图首尾相接，每次移动一张的宽度。 */
    left: 50%;
    right: auto;
    width: max(216vw, 250vh);
    transform: translateX(-25%);
    background: currentColor;
    mask: url('@/assets/images/world.svg') left center / 50% auto repeat-x;
    mask-mode: luminance;
  }
}
.dark-theme {
  background-color: #171a1d;
  --brand-shadow: #02071380;
  --caption-shadow: #050913cc;
  .world-map { color: #8fa8d7; opacity: .15; }
  .site-title { background-image: linear-gradient(to right, #8daaff, #bca5ff); }
}
.intro {
  position: relative;
  text-align: center;
  padding: 0 20px;
  p {
    margin: 0 0 2rem;
    font-size: 1.5rem;
    line-height: 1.5;
    opacity: .9;
    text-shadow: 0 1px 2px var(--caption-shadow, #fff);
  }
}
.site-title {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 15px;
  margin: 0 0 20px;
  font-size: clamp(32px, 9vw, 48px);
  font-weight: 700;
  letter-spacing: -.5px;
  filter: drop-shadow(0 2px 3px var(--brand-shadow, #34488a33));
  background: linear-gradient(to right, var(--theme-color), #a78bfa);
  background-clip: text;
  color: transparent;
  img { width: .833em; height: .833em; object-fit: contain; }
}
.enter {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  border-radius: 99px;
  border: 0;
  &:focus-visible { outline: 3px solid #689aff; outline-offset: 4px; }
  position: absolute;
  bottom: calc(env(safe-area-inset-bottom, 0px) + clamp(16px, 5vh, 40px));
  flex-direction: column;
  gap: 8px;
  font: inherit;
  font-size: .875rem;
  background: transparent;
  color: var(--secondary-text-color);
  svg { color: var(--theme-color); animation: bounce 2s infinite; }
  &:hover svg { animation-play-state: paused; }
}
@keyframes bounce {
  0%, 20%, 50%, 80%, 100% { transform: translateY(0); }
  40% { transform: translateY(-20px); }
  60% { transform: translateY(-10px); }
}

@media (max-width: 768px), (max-height: 500px) {
  .landing-page { flex: 1 0 auto; height: auto; min-height: 265px; }
  .top-toolbar {
    top: calc(12px + env(safe-area-inset-top, 0px));
    right: calc(12px + env(safe-area-inset-right, 0px));
    gap: 8px;
  }
  .intro { padding: 0 16px; }
  .site-title { gap: .26em; margin-bottom: 12px; font-size: clamp(32px, 9vw, 42px); }
  .intro p { margin-bottom: 0; font-size: 1.25rem; }
  .world-map::before { background-size: 52px 52px; }
  .enter { bottom: clamp(10px, 2.2dvh, 22px); gap: 2px; }
}
@media (max-width: 768px) and (orientation: portrait) {
  .world-map::after { width: 374dvh; }
}
@media (max-height: 500px) {
  .site-title { font-size: 30px; margin-bottom: 4px; }
  .intro p { font-size: 1rem; }
  .enter { bottom: 5px; flex-direction: row; gap: 5px; min-height: 44px; }
  .enter svg { width: 22px; animation: none; }
}
@media (max-width: 480px) {
  .intro p { font-size: 1rem; }
}
@keyframes map-drift {
  to { transform: translateX(-75%); }
}
@media (prefers-reduced-motion: no-preference) {
  .world-map::after { animation: map-drift 150s linear infinite; }
}
@media (prefers-reduced-motion: reduce) {
  .enter svg { animation: none; }
  .landing-page, .world-map { transition: none; }
}
</style>

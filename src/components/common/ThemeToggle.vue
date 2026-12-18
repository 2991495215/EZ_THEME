<template>
  <div ref="container" class="theme-selector" @keydown.esc.stop="closeMenu" @focusout="onFocusOut">
    <button ref="trigger" type="button" class="theme-toggle toolbar-menu-trigger"
      :title="$t('common.toggleTheme')" :aria-expanded="open"
      :aria-label="$t('common.toggleTheme') + ': ' + $t(modes[preference])" @click="open = !open">
      <Transition name="toolbar-icon">
        <ThemeIcon :key="preference" :mode="preference" :size="20" />
      </Transition>
    </button>
    <Transition name="dropdown-fade">
      <div v-if="open" class="theme-dropdown toolbar-menu-panel">
        <button v-for="(label, key) in modes" :key="key" type="button" class="toolbar-menu-item"
          :value="key" :aria-pressed="preference === key" @click="setTheme(key); closeMenu()">
          <ThemeIcon :mode="key" :size="18" />
          {{ $t(label) }}
        </button>
      </div>
    </Transition>
  </div>
</template>

<script setup>
import { h, ref } from 'vue';
import { onClickOutside } from '@vueuse/core';
import { useTheme } from '@/composables/useTheme';

const { preference, setTheme } = useTheme();
const modes = { system: 'common.themeSystem', light: 'common.themeLight', dark: 'common.themeDark' };

function ThemeIcon({ mode, size }) {
  return h('svg', {
    'aria-hidden': true, width: size, height: size, viewBox: '0 0 24 24', fill: 'none',
    stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round'
  }, mode === 'dark' ? [
    h('path', { d: 'M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z' })
  ] : [
    h('circle', { cx: 12, cy: 12, r: 4 }),
    mode === 'system' && h('path', { d: 'M12 8a4 4 0 0 1 0 8Z', fill: 'currentColor', stroke: 'none' }),
    h('path', { d: 'M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5' })
  ]);
}

const container = ref(null);
const trigger = ref(null);
const open = ref(false);

function closeMenu() {
  open.value = false;
  trigger.value.focus({ preventScroll: true });
}
function onFocusOut(event) {
  if (event.relatedTarget && !container.value.contains(event.relatedTarget)) open.value = false;
}
onClickOutside(container, () => { open.value = false; });
</script>

<style scoped>
.theme-selector { position: relative; }
.theme-dropdown svg { width: 24px; }
@media (prefers-reduced-motion: reduce) {
  .theme-selector .toolbar-menu-trigger, .theme-selector .toolbar-menu-panel, .theme-selector .toolbar-menu-item {
    transition: none;
    transform: none;
  }
}
</style>

<template>
  <button type="button" class="theme-toggle toolbar-menu-trigger" :title="$t(modes[preference])"
    :aria-label="$t('common.toggleTheme') + ': ' + $t(modes[preference])" @click="setTheme(next[preference])">
    <Transition name="toolbar-icon">
      <ThemeIcon :key="preference" :mode="preference" :size="20" />
    </Transition>
  </button>
</template>

<script setup>
import { h } from 'vue';
import { useTheme } from '@/composables/useTheme';

const next = { system: 'light', light: 'dark', dark: 'system' };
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
</script>
